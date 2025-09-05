// Example: Using Asynchronous Transcription with Google Cloud Storage
// This example shows how to configure and use the async transcription features

import { TranscriptionClient } from '@/lib/transcription/client';
import type { TranscriptionConfig, TranscriptionProgress } from '@/types/transcription';

export function ExampleAsyncTranscription() {
  const handleAsyncTranscription = async (audioBlob: Blob, transcriptId: string) => {
    // Configure transcription settings
    const config: TranscriptionConfig = {
      language: 'en-US',
      enableWordTimestamps: true,
      model: 'latest_long',
      sampleRate: 48000,
      
      // Async-specific settings
      useAsyncTranscription: true, // Force async mode
      asyncThresholdSeconds: 30, // Use async for audio longer than 30 seconds
    };

    // Set up progress tracking
    const onProgress = (progress: TranscriptionProgress) => {
      console.log(`Transcription ${progress.status}: ${progress.progress}%`);
      if (progress.currentText) {
        console.log('Current text:', progress.currentText);
      }
      if (progress.error) {
        console.error('Transcription error:', progress.error);
      }
    };

    // Set up result handling
    const onResult = (result: any) => {
      console.log('Transcription completed:', result);
    };

    // Initialize transcription client
    const client = new TranscriptionClient(onProgress, onResult);

    try {
      // Start transcription
      const transcriptText = await client.transcribeAudio(
        audioBlob,
        transcriptId,
        config
      );

      console.log('Final transcript:', transcriptText);
      return transcriptText;

    } catch (error) {
      console.error('Transcription failed:', error);
      throw error;
    }
  };

  return { handleAsyncTranscription };
}

// Example: Environment Configuration
/*
Add to your .env.local file:

# Required for all transcription
GOOGLE_CLOUD_API_KEY=your_api_key_here

# Required for async transcription
GCS_PROJECT_ID=your-gcp-project-id
GCS_BUCKET_NAME=your-bucket-name-for-audio-files
GCS_CREDENTIALS={"type":"service_account","project_id":"your-project","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"your-service-account@your-project.iam.gserviceaccount.com","client_id":"...","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"..."}
*/

// Example: Manual Async Mode Usage
export function ExampleManualAsyncMode() {
  const handleLongAudioTranscription = async (audioBlob: Blob, transcriptId: string) => {
    // For very long recordings (lectures, meetings, etc.)
    const config: TranscriptionConfig = {
      language: 'en-US',
      enableWordTimestamps: true,
      model: 'latest_long',
      sampleRate: 48000,
      
      // Force async mode regardless of duration
      useAsyncTranscription: true,
    };

    const client = new TranscriptionClient(
      // Progress callback
      (progress) => {
        switch (progress.status) {
          case 'uploading':
            console.log('Uploading audio to Google Cloud Storage...');
            break;
          case 'processing':
            console.log(`Processing: ${progress.progress}% - ${progress.currentText}`);
            break;
          case 'completed':
            console.log('Transcription completed!');
            break;
          case 'error':
            console.error('Error:', progress.error);
            break;
        }
      },
      // Result callback
      (result) => {
        console.log('Transcription result received:', result);
      }
    );

    const transcript = await client.transcribeAudio(audioBlob, transcriptId, config);
    
    // At this point:
    // 1. Audio has been transcribed using Google Speech-to-Text async API
    // 2. Text has been automatically chunked into searchable segments
    // 3. Embeddings have been generated using Google Gemini
    // 4. Everything is stored in Supabase with vector search capabilities
    // 5. Audio file has been cleaned up from Google Cloud Storage
    
    return transcript;
  };

  return { handleLongAudioTranscription };
}

// Example: How the Automatic Mode Selection Works
export function ExampleAutomaticModeSelection() {
  const handleSmartTranscription = async (audioBlob: Blob, transcriptId: string) => {
    const config: TranscriptionConfig = {
      language: 'en-US',
      enableWordTimestamps: true,
      model: 'latest_long',
      sampleRate: 48000,
      
      // Let the system choose based on duration
      // Default threshold is 60 seconds
      asyncThresholdSeconds: 60,
    };

    const client = new TranscriptionClient();

    // The system will automatically:
    // - Use sync mode for audio ≤ 60 seconds (faster, simpler)
    // - Use async mode for audio > 60 seconds (supports longer content)
    
    const transcript = await client.transcribeAudio(audioBlob, transcriptId, config);
    return transcript;
  };

  return { handleSmartTranscription };
}
