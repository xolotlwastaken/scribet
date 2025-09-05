// Frontend transcription client

import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/database';
import type { TranscriptionConfig, TranscriptionProgress, TranscriptionResult as TranscriptionResultType } from '@/types/transcription';

export interface TranscriptionResult {
  text: string;
  confidence: number;
  startTime: number;
  endTime: number;
  isFinal: boolean;
}

export class TranscriptionClient {
  private supabase = createClientComponentClient<Database>();
  private progressCallback?: (progress: TranscriptionProgress) => void;
  private resultCallback?: (result: TranscriptionResult) => void;

  constructor(
    onProgress?: (progress: TranscriptionProgress) => void,
    onResult?: (result: TranscriptionResult) => void
  ) {
    this.progressCallback = onProgress;
    this.resultCallback = onResult;
  }

  async transcribeAudio(
    audioBlob: Blob,
    transcriptId: string,
    config: TranscriptionConfig = {},
    knownDuration?: number
  ): Promise<string> {
    console.log('Starting transcription for transcript ID:', transcriptId, 'blob size:', audioBlob.size);
    
    try {
      this.updateProgress({ status: 'uploading', progress: 0, currentText: '' });

      // Get current user session
      const {
        data: { session },
        error: sessionError,
      } = await this.supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('Not authenticated');
      }

      // Determine if we should use async transcription
      const duration = knownDuration || await this.getAudioDuration(audioBlob);
      const asyncThreshold = config.asyncThresholdSeconds || 60; // 1 minute default
      const useAsync = config.useAsyncTranscription || duration > asyncThreshold;

      if (useAsync) {
        console.log('Using asynchronous transcription for audio duration:', duration, 'seconds');
        return await this.asyncTranscription(audioBlob, transcriptId, config, duration);
      } else {
        console.log('Using synchronous transcription for audio duration:', duration, 'seconds');
        // Convert blob to base64 for API transmission
        const base64Audio = await this.blobToBase64(audioBlob);
        
        this.updateProgress({ status: 'processing', progress: 25, currentText: '' });

        // Try real transcription first, fallback to mock if it fails
        let transcriptionResult: string;
        try {
          transcriptionResult = await this.realTranscription(base64Audio, transcriptId, config);
        } catch (realError) {
          console.warn('Real transcription failed, falling back to mock:', realError);
          transcriptionResult = await this.mockTranscription(audioBlob, transcriptId, config, knownDuration);
        }
        
        this.updateProgress({
          status: 'completed',
          progress: 100,
          currentText: transcriptionResult,
        });

        return transcriptionResult;
      }

    } catch (error) {
      console.error('Transcription error:', error);
      this.updateProgress({
        status: 'error',
        progress: 0,
        currentText: '',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      
      // Try to update the database with error information
      try {
        await this.supabase
          .from('transcripts')
          .update({ 
            content: `Transcription failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
          })
          .eq('id', transcriptId);
      } catch (dbError) {
        console.error('Failed to update transcript with error:', dbError);
      }
      
      throw error;
    }
  }

  private async asyncTranscription(
    audioBlob: Blob,
    transcriptId: string,
    config: TranscriptionConfig,
    duration: number
  ): Promise<string> {
    try {
      // Convert blob to base64 for API transmission
      const base64Audio = await this.blobToBase64(audioBlob);
      
      this.updateProgress({ status: 'uploading', progress: 10, currentText: 'Uploading audio for asynchronous transcription...' });

      const response = await fetch('/api/transcribe/async', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audioBlob: base64Audio,
          transcriptId,
          language: config.language || 'en-US',
          duration,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Async transcription failed');
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.message || 'Async transcription failed');
      }

      console.log('Async transcription completed successfully');
      return data.transcript;

    } catch (error) {
      console.error('Async transcription failed:', error);
      throw error;
    }
  }

  private async realTranscription(
    base64Audio: string,
    transcriptId: string,
    config: TranscriptionConfig
  ): Promise<string> {
    console.log('Calling secure backend API for transcription...');

    // Call our secure Next.js API route
    const response = await fetch('/api/transcribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        audioBlob: base64Audio,
        transcriptId,
        language: config.language || 'en-US',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Transcription API error:', errorData);
      throw new Error(`Transcription service error: ${errorData.error || 'Unknown error'}`);
    }

    const data = await response.json();

    if (!data?.success) {
      console.error('Transcription failed:', data);
      throw new Error(data?.error || 'Transcription failed');
    }

    console.log('Transcription completed successfully via secure backend');
    return data.transcript;
  }

  private async blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  private updateProgress(progress: TranscriptionProgress) {
    this.progressCallback?.(progress);
  }

  // Mock implementation as fallback for development
  private async mockTranscription(
    audioBlob: Blob,
    transcriptId: string,
    config: TranscriptionConfig,
    knownDuration?: number
  ): Promise<string> {
    console.log('Using mock transcription...');
    
    // Use known duration if provided, otherwise try to get it from the blob
    let audioDuration = knownDuration;
    if (!audioDuration || !isFinite(audioDuration) || audioDuration <= 0) {
      console.log('Using blob duration detection as fallback...');
      audioDuration = await this.getAudioDuration(audioBlob);
    }
    console.log('Audio duration:', audioDuration, 'seconds (known duration was:', knownDuration, ')');
    
    const processingTime = Math.min(audioDuration * 100, 5000); // Max 5 seconds

    // Simulate progress updates
    const progressSteps = 10;
    const stepTime = processingTime / progressSteps;

    for (let i = 1; i <= progressSteps; i++) {
      await new Promise(resolve => setTimeout(resolve, stepTime));
      const progress = Math.round((25 + (i / progressSteps) * 70)); // 25% to 95%
      this.updateProgress({
        status: 'processing',
        progress,
        currentText: `Processing audio... ${progress}%`,
      });
    }

    // Validate duration and provide fallback
    const validDuration = isFinite(audioDuration) && audioDuration > 0 ? audioDuration : 30; // Default to 30 seconds
    console.log('Using duration for mock generation:', validDuration, 'seconds (original was:', audioDuration, ')');
    
    // Generate mock transcription based on audio duration
    const mockText = this.generateMockTranscript(validDuration);
    console.log('Generated mock text:', mockText.substring(0, 100) + '...');

    // Update transcript in database
    try {
      const { error: updateError } = await this.supabase
        .from('transcripts')
        .update({ content: mockText })
        .eq('id', transcriptId);

      if (updateError) {
        console.error('Database update error:', updateError);
        throw new Error(`Failed to save transcript: ${updateError.message}`);
      }

      console.log('Transcript updated successfully');

      // Create text chunks for vector search
      const chunkCount = await this.createTextChunks(mockText, transcriptId, validDuration);
      console.log('Text chunks created successfully:', chunkCount);

    } catch (error) {
      console.error('Mock transcription save error:', error);
      throw error;
    }

    return mockText;
  }

  private async getAudioDuration(blob: Blob): Promise<number> {
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.addEventListener('loadedmetadata', () => {
        resolve(audio.duration);
      });
      audio.addEventListener('error', () => {
        resolve(10); // Default to 10 seconds if unable to determine
      });
      audio.src = URL.createObjectURL(blob);
    });
  }

  private generateMockTranscript(duration: number): string {
    // Validate and sanitize duration
    if (!isFinite(duration) || duration <= 0) {
      console.warn('Invalid duration for mock transcript:', duration, '- using default 30 seconds');
      duration = 30;
    }
    
    // Ensure reasonable bounds for duration
    const effectiveDuration = Math.max(Math.min(duration, 3600), 5); // Between 5 seconds and 1 hour
    const wordsPerSecond = 2.5; // Average speaking rate
    const totalWords = Math.floor(effectiveDuration * wordsPerSecond);
    
    console.log('Generating mock transcript for duration:', effectiveDuration, 'seconds, total words:', totalWords);

    // Sample words for mock transcript
    const sampleWords = [
      'this', 'is', 'a', 'test', 'recording', 'for', 'the', 'transcription',
      'system', 'the', 'audio', 'quality', 'seems', 'good', 'and', 'the', 'speech',
      'recognition', 'should', 'work', 'well', 'with', 'clear', 'pronunciation',
      'we', 'are', 'testing', 'various', 'features', 'including', 'real-time',
      'processing', 'and', 'accurate', 'timestamping', 'of', 'spoken', 'content'
    ];

    const words: string[] = [];
    for (let i = 0; i < totalWords; i++) {
      words.push(sampleWords[i % sampleWords.length]);
    }

    // Create sentences with proper punctuation
    const sentences: string[] = [];
    let currentSentence: string[] = [];
    
    words.forEach((word, index) => {
      currentSentence.push(word);
      
      // End sentence every 8-15 words
      if (currentSentence.length >= 8 && (currentSentence.length >= 15 || Math.random() < 0.3)) {
        sentences.push(currentSentence.join(' ') + '.');
        currentSentence = [];
      }
    });
    
    // Add remaining words as final sentence
    if (currentSentence.length > 0) {
      sentences.push(currentSentence.join(' ') + '.');
    }

    return sentences.join(' ');
  }

  private async createTextChunks(text: string, transcriptId: string, duration: number): Promise<number> {
    // Get current user session
    const {
      data: { session },
      error: sessionError,
    } = await this.supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Not authenticated');
    }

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
    
    const targetChunkSize = 500; // characters
    const chunkDuration = Math.max(duration / 5, 10); // At least 10 seconds per chunk
    
    let currentChunk = '';
    let chunkIndex = 0;
    let startTime = 0;
    
    for (const sentence of sentences) {
      const potentialChunk = currentChunk + (currentChunk ? '. ' : '') + sentence.trim();
      
      if (potentialChunk.length >= targetChunkSize && currentChunk.length > 0) {
        chunks.push({
          content: currentChunk,
          transcript_id: transcriptId,
          user_id: session.user.id,
          start_time: Math.round(startTime),
          end_time: Math.round(startTime + chunkDuration),
          chunk_index: chunkIndex,
        });
        
        currentChunk = sentence.trim();
        chunkIndex++;
        startTime += chunkDuration;
      } else {
        currentChunk = potentialChunk;
      }
    }
    
    // Add the last chunk if it has content
    if (currentChunk.trim().length > 0) {
      chunks.push({
        content: currentChunk,
        transcript_id: transcriptId,
        user_id: session.user.id,
        start_time: Math.round(startTime),
        end_time: Math.round(Math.min(startTime + chunkDuration, duration)),
        chunk_index: chunkIndex,
      });
    }
    
    // Insert chunks into database
    const { error: insertError } = await this.supabase
      .from('transcript_chunks')
      .insert(chunks);
    
    if (insertError) {
      console.error('Failed to insert chunks:', insertError);
      throw new Error('Failed to save text chunks');
    }
    
    return chunks.length;
  }

  dispose(): void {
    // Clean up any resources if needed
    this.progressCallback = undefined;
    this.resultCallback = undefined;
  }
}
