// Asynchronous transcription client using Google Cloud Storage and LongRunningRecognize

import { createClient } from '@supabase/supabase-js';
import { GoogleAuth } from 'google-auth-library';
import type { Database } from '@/types/database';
import { GCSClient, type UploadResult } from '@/lib/storage/gcs-client';
import { EmbeddingGenerator } from '@/lib/transcription/embeddings';
import type { TranscriptionConfig, TranscriptionProgress, TranscriptionResult } from '@/types/transcription';

export interface AsyncTranscriptionConfig extends TranscriptionConfig {
  gcsBucket: string;
  gcsProjectId: string;
  gcsCredentials?: any;
  gcsKeyFilename?: string;
  cleanupAfterTranscription?: boolean; // Whether to delete audio file after transcription
  pollingIntervalMs?: number; // How often to check operation status
  maxWaitTimeMs?: number; // Maximum time to wait for completion
}

export interface OperationStatus {
  name: string;
  done: boolean;
  result?: any;
  error?: any;
  metadata?: any;
}

export class AsyncTranscriptionClient {
  private supabase: ReturnType<typeof createClient<Database>>;
  private gcsClient: GCSClient;
  private embeddingGenerator?: EmbeddingGenerator;
  private googleAuth: GoogleAuth;
  private progressCallback?: (progress: TranscriptionProgress) => void;
  private resultCallback?: (result: TranscriptionResult) => void;

  constructor(
    config: AsyncTranscriptionConfig,
    onProgress?: (progress: TranscriptionProgress) => void,
    onResult?: (result: TranscriptionResult) => void
  ) {
    // Use service role for server-side operations
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
      throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable');
    }
    
    this.supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
    this.progressCallback = onProgress;
    this.resultCallback = onResult;

    // Initialize GoogleAuth with the same credentials as GCS
    this.googleAuth = new GoogleAuth({
      projectId: config.gcsProjectId,
      credentials: config.gcsCredentials,
      keyFilename: config.gcsKeyFilename,
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    });

    // Initialize GCS client
    this.gcsClient = new GCSClient({
      bucketName: config.gcsBucket,
      projectId: config.gcsProjectId,
      credentials: config.gcsCredentials,
      keyFilename: config.gcsKeyFilename,
    });

    // Initialize embedding generator if Google API key is available
    const googleApiKey = process.env.GOOGLE_GEMINI_API_KEY;
    if (googleApiKey) {
      this.embeddingGenerator = new EmbeddingGenerator(googleApiKey);
    }
  }

  /**
   * Main transcription method using asynchronous Google Speech-to-Text
   */
  async transcribeAudioAsync(
    audioBlob: Blob,
    transcriptId: string,
    config: AsyncTranscriptionConfig,
    userId: string,
    knownDuration?: number
  ): Promise<string> {
    console.log('Starting asynchronous transcription for transcript ID:', transcriptId, 'blob size:', audioBlob.size);
    
    try {
      this.updateProgress({ status: 'uploading', progress: 0, currentText: '' });

      // Use the passed userId instead of trying to get session
      if (!userId) {
        throw new Error('User ID is required for transcription');
      }

      // Step 1: Upload audio to Google Cloud Storage
      const fileName = `audio/${transcriptId}_${Date.now()}.webm`;
      const uploadResult = await this.uploadAudioToGCS(audioBlob, fileName, {
        transcriptId,
        userId: userId,
      });

      this.updateProgress({ status: 'processing', progress: 20, currentText: 'Audio uploaded, starting transcription...' });

      // Step 2: Start long-running transcription operation
      const operation = await this.startLongRunningRecognition(uploadResult.gcsUri, config);

      this.updateProgress({ status: 'processing', progress: 40, currentText: 'Transcription started, processing in background...' });

      // Step 3: Start background polling (don't wait for completion)
      this.startBackgroundPolling(operation.name, transcriptId, userId, config, fileName, knownDuration);

      // Return immediately with operation status
      return `Transcription started with operation ID: ${operation.name}. Processing will continue in background.`;

    } catch (error) {
      console.error('Async transcription error:', error);
      this.updateProgress({
        status: 'error',
        progress: 0,
        currentText: '',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      
      // Try to update the database with error information
      try {
        // TODO: Fix TypeScript inference issue with Supabase client types in service role context
        await (this.supabase as any)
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

  /**
   * Background polling method that continues processing without blocking the API response
   */
  private async startBackgroundPolling(
    operationName: string,
    transcriptId: string,
    userId: string,
    config: AsyncTranscriptionConfig,
    fileName: string,
    knownDuration?: number
  ): Promise<void> {
    // Run this in background without awaiting
    setTimeout(async () => {
      try {
        console.log(`Starting background polling for operation: ${operationName}`);
        
        // Step 4: Poll operation status until completion (in background)
        const transcriptionResult = await this.pollOperationStatus(
          operationName,
          config.pollingIntervalMs || 10000,
          config.maxWaitTimeMs || 1800000
        );

        // Extract text from transcription result
        const finalText = this.extractTranscriptionText(transcriptionResult);
        console.log(`Background transcription completed for transcript ${transcriptId}. Text length: ${finalText.length}`);

        // Step 5: Update transcript in database
        // TODO: Fix TypeScript inference issue with Supabase client types in service role context
        await (this.supabase as any)
          .from('transcripts')
          .update({ content: finalText })
          .eq('id', transcriptId);

        this.updateProgress({ status: 'completed', progress: 90, currentText: finalText.substring(0, 100) + '...' });

        // Step 6: Generate embeddings and create chunks (in background)
        if (this.embeddingGenerator) {
          await this.createTextChunks(finalText, transcriptId, userId, knownDuration || 0);
        }

        // Step 7: Cleanup GCS file if configured
        if (config.cleanupAfterTranscription) {
          try {
            await this.gcsClient.deleteFile(fileName);
            console.log(`Cleaned up GCS file: ${fileName}`);
          } catch (cleanupError) {
            console.warn('Failed to cleanup GCS file:', cleanupError);
          }
        }

        this.updateProgress({ status: 'completed', progress: 100, currentText: 'Transcription completed successfully' });
        console.log(`Background processing completed for transcript ${transcriptId}`);

      } catch (error) {
        console.error(`Background transcription failed for transcript ${transcriptId}:`, error);
        
        // Update transcript with error
        // TODO: Fix TypeScript inference issue with Supabase client types in service role context
        await (this.supabase as any)
          .from('transcripts')
          .update({ 
            content: `Background transcription failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
          })
          .eq('id', transcriptId);
      }
    }, 1000); // Start polling after 1 second delay
  }

  /**
   * Upload audio blob to Google Cloud Storage
   */
  private async uploadAudioToGCS(
    audioBlob: Blob,
    fileName: string,
    metadata: Record<string, string>
  ): Promise<UploadResult> {
    try {
      return await this.gcsClient.uploadAudio(audioBlob, fileName, metadata);
    } catch (error) {
      console.error('GCS upload failed:', error);
      throw new Error(`Failed to upload audio: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Start long-running recognition operation
   */
  private async startLongRunningRecognition(
    gcsUri: string,
    config: AsyncTranscriptionConfig
  ): Promise<OperationStatus> {
    // Get an authenticated client for the Speech API
    const authClient = await this.googleAuth.getClient();
    const accessToken = await authClient.getAccessToken();
    
    if (!accessToken.token) {
      throw new Error('Failed to get access token for Google Speech API');
    }

    const speechRequest = {
      config: {
        encoding: 'WEBM_OPUS',
        sampleRateHertz: 48000,
        languageCode: config.language || 'en-US',
        enableAutomaticPunctuation: true,
        enableWordTimeOffsets: true,
        enableWordConfidence: true,
        model: 'latest_long',
        useEnhanced: true,
        profanityFilter: false,
        maxAlternatives: 1,
        // Speaker diarization configuration (optional)
        // diarizationConfig: {
        //   enableSpeakerDiarization: false,
        //   minSpeakerCount: 1,
        //   maxSpeakerCount: 2,
        // }
      },
      audio: {
        uri: gcsUri,
      },
    };

    console.log('Starting long-running recognition for:', gcsUri);

    const response = await fetch(
      'https://speech.googleapis.com/v1/speech:longrunningrecognize',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken.token}`,
        },
        body: JSON.stringify(speechRequest),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Google Speech LongRunning API error:', errorData);
      throw new Error(`Long-running recognition failed: ${response.status} ${errorData}`);
    }

    const operation = await response.json();
    console.log('Long-running operation started:', operation.name);

    return operation;
  }

  /**
   * Poll operation status until completion
   */
  private async pollOperationStatus(
    operationName: string,
    intervalMs: number,
    maxWaitMs: number
  ): Promise<any> {
    // Get an authenticated client for the Speech API
    const authClient = await this.googleAuth.getClient();
    const accessToken = await authClient.getAccessToken();
    
    if (!accessToken.token) {
      throw new Error('Failed to get access token for Google Speech API polling');
    }

    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitMs) {
      const response = await fetch(
        `https://speech.googleapis.com/v1/operations/${operationName}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken.token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Operation polling failed: ${response.status} ${errorData}`);
      }

      const operation = await response.json();
      
      if (operation.done) {
        if (operation.error) {
          throw new Error(`Transcription operation failed: ${JSON.stringify(operation.error)}`);
        }
        return operation.response;
      }

      // Update progress based on elapsed time (rough estimate)
      const elapsed = Date.now() - startTime;
      const progressPercent = Math.min(40 + (elapsed / maxWaitMs) * 40, 79);
      this.updateProgress({
        status: 'processing',
        progress: progressPercent,
        currentText: 'Transcription in progress...',
      });

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }

    throw new Error('Transcription operation timed out');
  }

  /**
   * Extract transcription text from Google Speech API response
   */
  private extractTranscriptionText(response: any): string {
    if (!response.results || response.results.length === 0) {
      throw new Error('No transcription results received');
    }

    let fullTranscript = '';
    
    response.results.forEach((result: any) => {
      if (result.alternatives && result.alternatives.length > 0) {
        fullTranscript += result.alternatives[0].transcript + ' ';
      }
    });

    return fullTranscript.trim();
  }

  /**
   * Create text chunks with embeddings
   */
  private async createTextChunks(
    text: string,
    transcriptId: string,
    userId: string,
    duration: number
  ): Promise<number> {
    if (!this.embeddingGenerator) {
      console.warn('No embedding generator available, skipping chunk creation');
      return 0;
    } else {
      console.log('Embedding generator initialized successfully');
    }

    try {
      // Use the passed userId instead of trying to get session
      if (!userId) {
        throw new Error('User ID is required for chunk creation');
      }

      // Split text into chunks (similar to existing chunking logic)
      const words = text.split(' ');
      const chunks = [];
      const chunkSize = 150; // ~300-400 tokens
      const overlapSize = 30; // ~15-20% overlap

      let startTime = 0;
      const timePerChunk = duration / Math.ceil(words.length / chunkSize);

      for (let i = 0; i < words.length; i += chunkSize - overlapSize) {
        const chunkWords = words.slice(i, i + chunkSize);
        const chunkText = chunkWords.join(' ');
        
        const endTime = Math.min(startTime + timePerChunk, duration);
        
        chunks.push({
          content: chunkText,
          transcript_id: transcriptId,
          user_id: userId,
          start_time: Math.round(startTime),
          end_time: Math.round(endTime),
          chunk_index: Math.floor(i / (chunkSize - overlapSize)),
        });

        startTime = endTime - (timePerChunk * 0.2); // 20% overlap in time
      }

      // Insert chunks without embeddings first
      // TODO: Fix TypeScript inference issue with Supabase client types in service role context
      const { data: insertedChunks, error: insertError } = await (this.supabase as any)
        .from('transcript_chunks')
        .insert(chunks)
        .select('id, content');

      if (insertError) {
        throw new Error(`Failed to insert chunks: ${insertError.message}`);
      }

      // Generate embeddings for chunks
      if (insertedChunks && insertedChunks.length > 0) {
        console.log(`Generating embeddings for ${insertedChunks.length} chunks...`);
        const chunkTexts = (insertedChunks as any[]).map((chunk: any) => chunk.content);
        console.log('Sample chunk text:', chunkTexts[0]?.substring(0, 100) + '...');
        
        const embeddingResult = await this.embeddingGenerator.generateBatchEmbeddings(chunkTexts);
        console.log(`Generated ${embeddingResult.embeddings.length} embeddings, failed: ${embeddingResult.failedTexts.length}`);

        // Update chunks with embeddings
        // TODO: Fix TypeScript inference issue with Supabase client types in service role context
        for (let i = 0; i < (insertedChunks as any[]).length; i++) {
          const chunk = (insertedChunks as any[])[i];
          const embedding = embeddingResult.embeddings[i];

          if (embedding) {
            console.log(`Updating chunk ${chunk.id} with embedding of length ${embedding.embedding.length}`);
            await (this.supabase as any)
              .from('transcript_chunks')
              .update({ embedding: embedding.embedding })
              .eq('id', chunk.id);
          } else {
            console.warn(`No embedding available for chunk ${i}: ${chunk.content.substring(0, 50)}...`);
          }
        }
      } else {
        console.log('No chunks inserted, skipping embedding generation');
      }

      return chunks.length;

    } catch (error) {
      console.error('Failed to create text chunks:', error);
      throw error;
    }
  }

  private updateProgress(progress: TranscriptionProgress) {
    this.progressCallback?.(progress);
  }

  /**
   * Test GCS connection
   */
  async testGCSConnection(): Promise<boolean> {
    return await this.gcsClient.testConnection();
  }
}
