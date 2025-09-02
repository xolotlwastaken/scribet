// Supabase Edge Function for audio transcription using Google Cloud Speech-to-Text

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

interface TranscriptionRequest {
  audioBlob: string; // Base64 encoded audio
  language?: string;
  userId: string;
  transcriptId: string;
}

interface TranscriptionChunk {
  text: string;
  startTime: number;
  endTime: number;
  confidence: number;
  isFinal: boolean;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Verify user authentication
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const body: TranscriptionRequest = await req.json();
    
    if (!body.audioBlob || !body.transcriptId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Verify user owns the transcript
    const { data: transcript, error: transcriptError } = await supabaseClient
      .from('transcripts')
      .select('id, user_id')
      .eq('id', body.transcriptId)
      .eq('user_id', user.id)
      .single();

    if (transcriptError || !transcript) {
      return new Response(
        JSON.stringify({ error: 'Transcript not found or unauthorized' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Convert base64 audio to binary
    const audioBuffer = Uint8Array.from(atob(body.audioBlob), c => c.charCodeAt(0));
    
    // Get Google Cloud API key
    const googleApiKey = Deno.env.get('GOOGLE_CLOUD_API_KEY');
    if (!googleApiKey) {
      return new Response(
        JSON.stringify({ error: 'Google Cloud API key not configured' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Google Cloud Speech-to-Text API configuration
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
        // Add profanity filter and speaker diarization if needed
        profanityFilter: false,
        enableSpeakerDiarization: false,
      },
      audio: {
        content: btoa(String.fromCharCode(...audioBuffer)),
      },
    };

    console.log(`Starting transcription for transcript ${body.transcriptId}`);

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
      return new Response(
        JSON.stringify({ error: 'Speech recognition failed', details: errorData }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const speechResponse = await response.json();
    
    if (!speechResponse.results || speechResponse.results.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No transcription results' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Process transcription results
    let fullTranscript = '';
    const chunks: TranscriptionChunk[] = [];
    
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
    const { error: updateError } = await supabaseClient
      .from('transcripts')
      .update({
        content: fullTranscript.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', body.transcriptId)
      .eq('user_id', user.id);

    if (updateError) {
      console.error('Failed to update transcript:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to save transcript' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Process text into chunks for vector embedding
    const textChunkCount = await processTextIntoChunks(fullTranscript.trim(), body.transcriptId, user.id);
    
    // Generate embeddings for chunks (this will be handled by another function)
    // We'll implement this in the next step
    
    console.log(`Transcription completed for transcript ${body.transcriptId}`);
    console.log(`Generated ${chunks.length} transcription chunks and ${textChunkCount} text chunks`);

    return new Response(
      JSON.stringify({
        success: true,
        transcript: fullTranscript.trim(),
        chunks,
        textChunks: textChunkCount,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Transcription error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

// Helper function to chunk text for vector embedding
async function processTextIntoChunks(
  text: string, 
  transcriptId: string, 
  userId: string
): Promise<number> {
  // Split text into sentences
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  const chunks: Array<{
    content: string;
    transcript_id: string;
    user_id: string;
    start_time: number;
    end_time: number;
    chunk_index: number;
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
  
  // Insert chunks into database (without embeddings for now)
  const supabaseClient = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  );
  
  const { error: insertError } = await supabaseClient
    .from('transcript_chunks')
    .insert(chunks);
  
  if (insertError) {
    console.error('Failed to insert chunks:', insertError);
    throw new Error('Failed to save text chunks');
  }
  
  return chunks.length;
}
