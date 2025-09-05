// Recording page

'use client';

import { useState, useCallback, Suspense } from 'react';
import { AudioRecorderComponent } from '@/components/recording/audio-recorder';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ArrowLeft, FolderOpen, Save, FileText, Mic2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { AudioChunk } from '@/types/audio';
import { TranscriptionClient } from '@/lib/transcription/client';
import type { TranscriptionProgress } from '@/types/transcription';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { AuthGuard } from '@/components/auth/auth-guard';
import { useAuth } from '@/components/auth/auth-provider';
import type { Database } from '@/types/database';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function RecordingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const folderId = searchParams.get('folder');
  const supabase = createClientComponentClient<Database>();
  const { user } = useAuth();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [transcriptionProgress, setTranscriptionProgress] = useState<TranscriptionProgress>({
    status: 'idle',
    progress: 0,
    currentText: '',
  });
  const [currentTranscriptId, setCurrentTranscriptId] = useState<string | null>(null);

  const handleRecordingComplete = useCallback(async (blob: Blob, duration: number) => {
    setRecordingBlob(blob);
    setRecordingDuration(duration);
    
    // Auto-generate title if empty
    if (!title.trim()) {
      const now = new Date();
      setTitle(`Recording ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`);
    }
  }, [title]);

  const handleChunkAvailable = useCallback((chunk: AudioChunk) => {
    // Could implement real-time streaming/upload here
    console.log('Audio chunk available:', chunk.blob.size, 'bytes');
  }, []);

  const handleError = useCallback((error: Error) => {
    console.error('Recording error:', error);
    // Could show toast notification here
  }, []);

  const handleSave = useCallback(async () => {
    if (!recordingBlob || !title.trim() || !user) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // First create the transcript record in the database
      const { data: transcript, error: transcriptError } = await supabase
        .from('transcripts')
        .insert({
          user_id: user.id,
          title: title.trim(),
          content: '', // Will be filled by transcription
          duration: Math.round(recordingDuration),
          folder_id: folderId || null,
        })
        .select('id')
        .single();

      if (transcriptError || !transcript) {
        throw new Error(`Failed to create transcript: ${transcriptError?.message}`);
      }

      setCurrentTranscriptId(transcript.id);
      setUploadProgress(50);

      // Start transcription process
      setIsTranscribing(true);
      
      // Configure transcription based on duration
      const useAsyncForLongAudio = recordingDuration > 60; // Auto-switch to async for audio > 1 minute
      
      const transcriptionConfig = {
        language: 'en-US',
        enableWordTimestamps: true,
        model: 'latest_long',
        sampleRate: 48000,
        useAsyncTranscription: useAsyncForLongAudio,
        asyncThresholdSeconds: 60, // Use async for recordings longer than 1 minute
      };

      const transcriptionClient = new TranscriptionClient(
        (progress) => {
          setTranscriptionProgress(progress);
          
          // Update upload progress based on transcription progress
          if (progress.status === 'processing') {
            setUploadProgress(50 + (progress.progress * 0.5)); // 50-100%
          }
        },
        undefined
      );

      try {
        console.log(`Starting transcription (${useAsyncForLongAudio ? 'async' : 'sync'} mode) for ${recordingDuration}s audio`);
        
        const transcriptionResult = await transcriptionClient.transcribeAudio(
          recordingBlob,
          transcript.id,
          transcriptionConfig,
          recordingDuration // Pass the known duration from the recorder
        );

        console.log('Transcription completed:', transcriptionResult);
        setUploadProgress(100);

        // Show success and redirect after a short delay
        setTimeout(() => {
          router.push(`/transcripts/${transcript.id}`);
        }, 1500);

      } catch (transcriptionError) {
        console.error('Transcription failed:', transcriptionError);
        setTranscriptionProgress({
          status: 'error',
          progress: 0,
          currentText: '',
          error: transcriptionError instanceof Error ? transcriptionError.message : 'Transcription failed',
        });
      } finally {
        transcriptionClient.dispose();
        setIsTranscribing(false);
      }

    } catch (error) {
      console.error('Save error:', error);
      setUploadProgress(0);
      setTranscriptionProgress({
        status: 'error',
        progress: 0,
        currentText: '',
        error: error instanceof Error ? error.message : 'Failed to save recording',
      });
    } finally {
      setIsUploading(false);
    }
  }, [recordingBlob, title, recordingDuration, folderId, router, supabase, user]);

  const canSave = recordingBlob && title.trim() && !isUploading && !isTranscribing && user;

  return (
    <div className={cn('min-h-screen bg-gray-50')}>
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/folders">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              {folderId && (
                <div className="flex items-center text-sm text-gray-500">
                  <FolderOpen className="w-4 h-4 mr-1" />
                  Recording in folder
                </div>
              )}
            </div>
            <Button
              onClick={handleSave}
              disabled={!canSave}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Save className="w-4 h-4 mr-2" />
              {isUploading ? 'Saving...' : isTranscribing ? 'Transcribing...' : 'Save & Transcribe'}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Recording Details */}
        <Card>
          <CardHeader>
            <CardTitle>Recording Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter recording title..."
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </CardContent>
        </Card>

        {/* Audio Recorder */}
        <AudioRecorderComponent
          onRecordingComplete={handleRecordingComplete}
          onChunkAvailable={handleChunkAvailable}
          onError={handleError}
          autoUpload={false}
        />

        {/* Upload & Transcription Progress */}
        {(isUploading || isTranscribing) && (
          <Card>
            <CardContent className="py-6">
              <div className="space-y-4">
                {isUploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Saving recording...</span>
                      <span>{Math.round(uploadProgress)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
                
                {isTranscribing && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2">
                        <Mic2 className="w-4 h-4 text-blue-600" />
                        <span>
                          {transcriptionProgress.status === 'processing' ? 
                            `Transcribing audio (${recordingDuration > 60 ? 'Async mode for long audio' : 'Sync mode'})...` :
                           transcriptionProgress.status === 'uploading' ? 
                            `${recordingDuration > 60 ? 'Uploading to cloud storage' : 'Preparing audio'}...` :
                           transcriptionProgress.status === 'completed' ? 'Transcription complete!' :
                           transcriptionProgress.status === 'error' ? 'Transcription failed' :
                           'Starting transcription...'}
                        </span>
                      </div>
                      <span>{Math.round(transcriptionProgress.progress)}%</span>
                    </div>
                    
                    {recordingDuration > 60 && transcriptionProgress.status !== 'error' && (
                      <div className="text-xs text-gray-500 bg-blue-50 px-2 py-1 rounded">
                        ℹ️ Using asynchronous transcription for longer audio ({Math.round(recordingDuration)}s). 
                        This may take a few minutes but supports up to 8 hours of audio.
                      </div>
                    )}
                    
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={cn(
                          "h-2 rounded-full transition-all duration-300",
                          transcriptionProgress.status === 'error' ? 'bg-red-600' : 
                          transcriptionProgress.status === 'completed' ? 'bg-green-600' : 
                          'bg-blue-600'
                        )}
                        style={{ width: `${transcriptionProgress.progress}%` }}
                      />
                    </div>
                    
                    {transcriptionProgress.currentText && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600 font-medium mb-1">Transcription Preview:</p>
                        <p className="text-sm text-gray-800">{transcriptionProgress.currentText}</p>
                      </div>
                    )}
                    
                    {transcriptionProgress.error && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-700">{transcriptionProgress.error}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recording Info & Next Steps */}
        {recordingBlob && (
          <Card>
            <CardHeader>
              <CardTitle>Recording Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
                <div>
                  <div className="font-medium text-gray-900">Duration</div>
                  <div className="text-gray-600">{Math.round(recordingDuration)}s</div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">Size</div>
                  <div className="text-gray-600">
                    {(recordingBlob.size / 1024 / 1024).toFixed(2)}MB
                  </div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">Format</div>
                  <div className="text-gray-600">WebM Audio</div>
                </div>
              </div>
              
              {currentTranscriptId && (
                <div className="border-t pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-gray-900">Transcript Created</h4>
                      <p className="text-sm text-gray-600">
                        Your recording has been saved and is being transcribed
                      </p>
                    </div>
                    <Link href={`/transcripts/${currentTranscriptId}`}>
                      <Button variant="outline" size="sm">
                        <FileText className="w-4 h-4 mr-2" />
                        View Transcript
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function RecordingPage() {
  return (
    <AuthGuard requireAuth={true}>
      <Suspense fallback={<div>Loading...</div>}>
        <RecordingPageContent />
      </Suspense>
    </AuthGuard>
  );
}
