// Next.js API route for Google Speech-to-Text transcription

import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';
import { EmbeddingGenerator } from '@/lib/transcription/embeddings';

interface TranscriptionRequest {
  audioBlob: string; // Base64 encoded audio
  transcriptId: string;
  language?: string;
}

// Helper function to estimate audio duration from base64 size
function estimateAudioDuration(base64Audio: string): number {
  // Remove data URL prefix if present
  const base64Data = base64Audio.replace(/^data:audio\/[a-z]+;base64,/, '');
  
  // Estimate: 1 second of WEBM audio ≈ 16KB base64 (very rough estimate)
  // This is a rough approximation and may not be accurate for all audio
  const sizeKB = (base64Data.length * 3) / 4 / 1024; // Convert base64 to approximate KB
  const estimatedSeconds = sizeKB / 16; // Very rough estimate
  
  return estimatedSeconds;
}

export async function POST(request: NextRequest) {
  try {
    // Initialize Supabase client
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
    const body: TranscriptionRequest = await request.json();
    
    if (!body.audioBlob || !body.transcriptId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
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

    // Get Google Cloud API key from server environment
    const googleApiKey = process.env.GOOGLE_CLOUD_API_KEY;
    if (!googleApiKey) {
      return NextResponse.json(
        { error: 'Google Cloud API key not configured on server' },
        { status: 500 }
      );
    }

    // Prepare Google Speech-to-Text API request
    const speechRequest = {
      config: {
        encoding: 'WEBM_OPUS',
        sampleRateHertz: 48000,
        languageCode: body.language || 'en-US',
        enableAutomaticPunctuation: true,
        enableWordTimeOffsets: true,
        enableWordConfidence: true,
        model: 'latest_long',
        useEnhanced: true,
        profanityFilter: false,
      },
      audio: {
        content: body.audioBlob,
      },
    };

    console.log(`Starting transcription for transcript ${body.transcriptId}`);

    // Estimate audio duration
    const estimatedDuration = estimateAudioDuration(body.audioBlob);
    console.log(`Estimated audio duration: ${estimatedDuration.toFixed(1)} seconds`);

    // For audio longer than 45 seconds, return an error with guidance
    // (leaving some buffer below the 60-second limit)
    if (estimatedDuration > 45) {
      console.log('Audio too long for sync recognition, requires chunking or async processing');
      
      // Update transcript with error status
      await supabase
        .from('transcripts')
        .update({
          content: '',
          status: 'failed',
          updated_at: new Date().toISOString(),
        })
        .eq('id', body.transcriptId);

      return NextResponse.json(
        { 
          error: 'Audio file too long', 
          message: 'Please record shorter audio segments (under 45 seconds) or split your recording into smaller parts.',
          estimatedDuration: Math.round(estimatedDuration),
          maxDuration: 45
        },
        { status: 400 }
      );
    }

    // Call Google Cloud Speech-to-Text API
    const response = await fetch(
      `https://speech.googleapis.com/v1/speech:recognize?key=${googleApiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(speechRequest),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Google Speech API error:', errorData);
      return NextResponse.json(
        { error: 'Speech recognition failed', details: errorData },
        { status: 500 }
      );
    }

    const speechResponse = await response.json();
    
    if (!speechResponse.results || speechResponse.results.length === 0) {
      return NextResponse.json(
        { error: 'No transcription results' },
        { status: 400 }
      );
    }

    // Process transcription results
    let fullTranscript = '';
    const chunks: Array<{
      text: string;
      startTime: number;
      endTime: number;
      confidence: number;
      isFinal: boolean;
    }> = [];
    
    speechResponse.results.forEach((result: any, index: number) => {
      if (result.alternatives && result.alternatives[0]) {
        const alternative = result.alternatives[0];
        const text = alternative.transcript || '';
        
        fullTranscript += text + ' ';
        
        // Extract timing information
        const words = alternative.words || [];
        const startTime = words[0]?.startTime?.seconds || 0;
        const endTime = words[words.length - 1]?.endTime?.seconds || 0;
        const confidence = alternative.confidence || 0;
        
        chunks.push({
          text: text.trim(),
          startTime: Number(startTime),
          endTime: Number(endTime),
          confidence: Number(confidence),
          isFinal: true,
        });
      }
    });

    // Update transcript in database
    const { error: updateError } = await supabase
      .from('transcripts')
      .update({
        content: fullTranscript.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', body.transcriptId)
      .eq('user_id', session.user.id);

    if (updateError) {
      console.error('Failed to update transcript:', updateError);
      return NextResponse.json(
        { error: 'Failed to save transcript' },
        { status: 500 }
      );
    }

    // Process text into chunks for vector embedding
    console.log(`Starting text chunking for transcript content: ${fullTranscript.trim().length} characters`);
    const textChunkCount = await processTextIntoChunks(
      fullTranscript.trim(), 
      body.transcriptId, 
      session.user.id,
      supabase
    );
    
    console.log(`Transcription completed for transcript ${body.transcriptId}`);
    console.log(`Generated ${chunks.length} transcription chunks and ${textChunkCount} text chunks`);

    return NextResponse.json({
      success: true,
      transcript: fullTranscript.trim(),
      chunks,
      textChunks: textChunkCount,
    });

  } catch (error) {
    console.error('Transcription error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Helper function to chunk text for vector embedding
async function processTextIntoChunks(
  text: string, 
  transcriptId: string, 
  userId: string,
  supabase: any
): Promise<number> {
  console.log(`processTextIntoChunks called with text length: ${text.length}`);
  
  // Get Google AI API key for embeddings
  const googleApiKey = process.env.GOOGLE_CLOUD_API_KEY;
  if (!googleApiKey) {
    console.error('Google AI API key not configured for embeddings');
    throw new Error('API key not configured for embeddings');
  }

  console.log('Google AI API key found for embeddings');

  // Initialize embedding generator
  const embeddingGenerator = new EmbeddingGenerator(googleApiKey);

  // Split text into sentences
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  console.log(`Split text into ${sentences.length} sentences`);
  
  const chunks: Array<{
    content: string;
    transcript_id: string;
    user_id: string;
    start_time: number;
    end_time: number;
    chunk_index: number;
    embedding?: number[];
  }> = [];
  
  const targetChunkSize = 500; // tokens (approximately 300-800 words)
  const overlapPercentage = 0.2; // 20% overlap
  
  let currentChunk = '';
  let chunkIndex = 0;
  let startTime = 0;
  
  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i].trim();
    const potentialChunk = currentChunk + (currentChunk ? '. ' : '') + sentence;
    
    // Rough token estimation (1 token ≈ 0.75 words)
    const estimatedTokens = potentialChunk.split(/\s+/).length * 0.75;
    
    if (estimatedTokens >= targetChunkSize && currentChunk.length > 0) {
      // Calculate overlap
      const overlapSize = Math.floor(currentChunk.split(/\s+/).length * overlapPercentage);
      const overlapText = currentChunk.split(/\s+/).slice(-overlapSize).join(' ');
      
      chunks.push({
        content: currentChunk,
        transcript_id: transcriptId,
        user_id: userId,
        start_time: startTime,
        end_time: startTime + 30, // Estimated 30 seconds per chunk
        chunk_index: chunkIndex,
      });
      
      // Start new chunk with overlap
      currentChunk = overlapText + (overlapText ? '. ' : '') + sentence;
      chunkIndex++;
      startTime += 25; // 25 seconds to account for overlap
    } else {
      currentChunk = potentialChunk;
    }
  }
  
  // Add the last chunk if it has content
  if (currentChunk.trim().length > 0) {
    chunks.push({
      content: currentChunk,
      transcript_id: transcriptId,
      user_id: userId,
      start_time: startTime,
      end_time: startTime + 30,
      chunk_index: chunkIndex,
    });
  }

  console.log(`Created ${chunks.length} chunks for embedding generation`);

  // Generate embeddings for all chunks
  if (chunks.length > 0) {
    console.log(`Generating embeddings for ${chunks.length} chunks...`);
    try {
      const chunkTexts = chunks.map(chunk => chunk.content);
      const embeddingResult = await embeddingGenerator.generateBatchEmbeddings(chunkTexts);
      
      // Add embeddings to chunks
      for (let i = 0; i < chunks.length; i++) {
        if (embeddingResult.embeddings[i]) {
          chunks[i].embedding = embeddingResult.embeddings[i].embedding;
        }
      }
      
      console.log(`Generated ${embeddingResult.embeddings.length} embeddings, failed: ${embeddingResult.failedTexts.length}`);
      
      if (embeddingResult.failedTexts.length > 0) {
        console.warn('Some embeddings failed:', embeddingResult.failedTexts);
      }
    } catch (error) {
      console.error('Failed to generate embeddings:', error);
      // Continue without embeddings rather than failing entirely
    }
  } else {
    console.log('No chunks created - skipping embedding generation');
  }
  
  // Insert chunks into database
  const { error: insertError } = await supabase
    .from('transcript_chunks')
    .insert(chunks);
  
  if (insertError) {
    console.error('Failed to insert chunks:', insertError);
    throw new Error('Failed to save text chunks');
  }
  
  return chunks.length;
}
