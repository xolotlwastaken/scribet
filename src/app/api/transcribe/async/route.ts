// Next.js API route for asynchronous Google Speech-to-Text transcription

import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';
import { AsyncTranscriptionClient, type AsyncTranscriptionConfig } from '@/lib/transcription/async-client';

interface AsyncTranscriptionRequest {
  audioBlob: string; // Base64 encoded audio
  transcriptId: string;
  language?: string;
  duration?: number;
}

export async function POST(request: NextRequest) {
  try {
    // Initialize Supabase client with cookies
    const supabase = createRouteHandlerClient<Database>({ cookies });

    // Verify user authentication
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse request body
    const body: AsyncTranscriptionRequest = await request.json();
    
    if (!body.audioBlob || !body.transcriptId) {
      return NextResponse.json(
        { error: 'Missing required fields: audioBlob, transcriptId' },
        { status: 400 }
      );
    }

    // Verify user owns the transcript
    const { data: transcript, error: transcriptError } = await supabase
      .from('transcripts')
      .select('id, user_id')
      .eq('id', body.transcriptId)
      .eq('user_id', session.user.id)
      .single();

    if (transcriptError || !transcript) {
      return NextResponse.json(
        { error: 'Transcript not found or unauthorized' },
        { status: 404 }
      );
    }

    // Get required environment variables
    const googleApiKey = process.env.GOOGLE_CLOUD_API_KEY;
    const gcsBucket = process.env.GCS_BUCKET_NAME;
    const gcsProjectId = process.env.GCS_PROJECT_ID;
    const gcsCredentials = process.env.GCS_CREDENTIALS;
    const gcsKeyFile = process.env.GCS_KEY_FILE;

    if (!googleApiKey) {
      return NextResponse.json(
        { error: 'Google Cloud API key not configured on server' },
        { status: 500 }
      );
    }

    if (!gcsBucket || !gcsProjectId) {
      return NextResponse.json(
        { error: 'Google Cloud Storage not configured' },
        { status: 500 }
      );
    }

    // Parse GCS credentials if provided, or use key file
    let parsedCredentials;
    let keyFilename;
    
    if (gcsKeyFile) {
      // Use key file method (recommended)
      keyFilename = gcsKeyFile;
    } else if (gcsCredentials) {
      // Use inline credentials method
      try {
        parsedCredentials = JSON.parse(gcsCredentials);
      } catch (error) {
        console.error('Failed to parse GCS credentials:', error);
        return NextResponse.json(
          { error: 'Invalid GCS credentials configuration' },
          { status: 500 }
        );
      }
    } else {
      return NextResponse.json(
        { error: 'No GCS authentication method configured (need either GCS_KEY_FILE or GCS_CREDENTIALS)' },
        { status: 500 }
      );
    }

    // Convert base64 to blob
    const audioBuffer = Buffer.from(body.audioBlob, 'base64');
    const audioBlob = new Blob([audioBuffer], { type: 'audio/webm' });

    // Check audio size (for asynchronous recognition, we can handle larger files)
    const maxSizeBytes = 1024 * 1024 * 1024; // 1GB limit for async
    if (audioBlob.size > maxSizeBytes) {
      return NextResponse.json(
        { 
          error: 'Audio file too large for processing',
          message: 'Audio files must be under 1GB for asynchronous transcription.',
          maxSize: maxSizeBytes,
          actualSize: audioBlob.size
        },
        { status: 400 }
      );
    }

    // Configure async transcription
    const config: AsyncTranscriptionConfig = {
      language: body.language || 'en-US',
      enablePartialResults: false,
      enableWordTimestamps: true,
      model: 'latest_long',
      sampleRate: 48000,
      gcsBucket,
      gcsProjectId,
      gcsCredentials: parsedCredentials,
      gcsKeyFilename: keyFilename,
      cleanupAfterTranscription: true, // Clean up GCS files after transcription
      pollingIntervalMs: 10000, // Check every 10 seconds (less frequent)
      maxWaitTimeMs: 1800000, // Wait up to 30 minutes for very long audio
    };

    // Initialize async transcription client
    const asyncClient = new AsyncTranscriptionClient(config);

    // Test GCS connection before proceeding
    const gcsConnectionTest = await asyncClient.testGCSConnection();
    if (!gcsConnectionTest) {
      return NextResponse.json(
        { error: 'Failed to connect to Google Cloud Storage' },
        { status: 500 }
      );
    }

    // Start asynchronous transcription
    const transcriptionResult = await asyncClient.transcribeAudioAsync(
      audioBlob,
      body.transcriptId,
      config,
      session.user.id,
      body.duration
    );

    console.log(`Async transcription completed for transcript ${body.transcriptId}`);

    return NextResponse.json({
      success: true,
      transcript: transcriptionResult,
      transcriptId: body.transcriptId,
      message: 'Asynchronous transcription completed successfully',
    });

  } catch (error) {
    console.error('Async transcription API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Transcription failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        details: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.stack : String(error)) : undefined
      },
      { status: 500 }
    );
  }
}
