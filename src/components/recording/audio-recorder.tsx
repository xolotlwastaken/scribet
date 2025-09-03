// Main audio recorder component

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { AudioRecorder } from '@/lib/audio/recorder';
import { AudioLevelAnalyzer } from '@/lib/audio/level-analyzer';
import { AudioStreamProcessor } from '@/lib/audio/stream-processor';
import { RecordingControls } from './recording-controls';
import { LevelMeter, MultiLevelMeter } from './level-meter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, Download, Upload } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { RecordingState, AudioChunk } from '@/types/audio';

interface AudioRecorderComponentProps {
  onRecordingComplete?: (blob: Blob, duration: number) => void;
  onChunkAvailable?: (chunk: AudioChunk) => void;
  onError?: (error: Error) => void;
  autoUpload?: boolean;
  className?: string;
}

export function AudioRecorderComponent({
  onRecordingComplete,
  onChunkAvailable,
  onError,
  autoUpload = false,
  className,
}: AudioRecorderComponentProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
    audioLevel: 0,
    chunks: [],
    error: null,
  });

  const [isSupported, setIsSupported] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [lastRecording, setLastRecording] = useState<{ blob: Blob; duration: number } | null>(null);

  const recorderRef = useRef<AudioRecorder | null>(null);
  const levelAnalyzerRef = useRef<AudioLevelAnalyzer | null>(null);
  const streamProcessorRef = useRef<AudioStreamProcessor | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const autoStopRef = useRef<boolean>(false);

  // Check browser support on mount
  useEffect(() => {
    setIsSupported(AudioRecorder.isSupported());
  }, []);

  const cleanup = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    recorderRef.current?.cleanup();
    levelAnalyzerRef.current?.cleanup();
    
    recorderRef.current = null;
    levelAnalyzerRef.current = null;
    streamProcessorRef.current = null;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  const updateDurationAndLevel = useCallback(() => {
    if (!recorderRef.current) return;

    const currentDuration = recorderRef.current.getDuration();
    
    setRecordingState(prev => ({
      ...prev,
      duration: currentDuration,
      audioLevel: recorderRef.current?.getLevel() || 0,
    }));

    // Auto-stop at 45 seconds to prevent API errors
    if (currentDuration >= 45 && recordingState.isRecording && !recordingState.isPaused && !autoStopRef.current) {
      autoStopRef.current = true;
      console.log('Auto-stopping recording at 45 seconds');
      // Trigger stop in the next tick to avoid state update issues
      setTimeout(async () => {
        try {
          const blob = await recorderRef.current?.stop();
          if (blob) {
            const duration = recorderRef.current?.getDuration() || currentDuration;
            setLastRecording({ blob, duration });
            onRecordingComplete?.(blob, duration);
            
            setRecordingState(prev => ({
              ...prev,
              isRecording: false,
              isPaused: false,
              duration: 0,
              audioLevel: 0,
              chunks: [],
              error: null,
            }));
          }
        } catch (error) {
          console.error('Error during auto-stop:', error);
          setRecordingState(prev => ({
            ...prev,
            error: error instanceof Error ? error.message : 'Auto-stop failed',
          }));
        }
      }, 100);
    }
  }, [recordingState.isRecording, recordingState.isPaused, onRecordingComplete]);

  const handleStart = useCallback(async () => {
    try {
      setPermissionDenied(false);
      setRecordingState(prev => ({ ...prev, error: null }));

      // Initialize recorder
      recorderRef.current = new AudioRecorder();
      streamProcessorRef.current = new AudioStreamProcessor();

      // Set up event handlers
      recorderRef.current.onStateChange = (state) => {
        setRecordingState(state);
      };

      recorderRef.current.onDataAvailable = (chunk) => {
        streamProcessorRef.current?.processChunk(chunk);
      };

      recorderRef.current.onError = (error) => {
        setRecordingState(prev => ({ ...prev, error: error.message }));
        onError?.(error);
      };

      // Set up stream processor
      streamProcessorRef.current.onChunkReady = (chunk) => {
        onChunkAvailable?.(chunk);
      };

      streamProcessorRef.current.onError = (error) => {
        setRecordingState(prev => ({ ...prev, error: error.message }));
        onError?.(error);
      };

      // Start recording
      await recorderRef.current.start();

      // Start level monitoring
      intervalRef.current = setInterval(updateDurationAndLevel, 100);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start recording';
      
      if (errorMessage.includes('Permission denied') || errorMessage.includes('NotAllowedError')) {
        setPermissionDenied(true);
      }

      setRecordingState(prev => ({ ...prev, error: errorMessage }));
      onError?.(error instanceof Error ? error : new Error(errorMessage));
      cleanup();
    }
  }, [onChunkAvailable, onError, updateDurationAndLevel, cleanup]);

  const handlePause = useCallback(() => {
    recorderRef.current?.pause();
  }, []);

  const handleResume = useCallback(() => {
    recorderRef.current?.resume();
  }, []);

  const handleStop = useCallback(async () => {
    try {
      if (!recorderRef.current) return;

      const blob = await recorderRef.current.stop();
      const duration = recorderRef.current.getDuration();

      setLastRecording({ blob, duration });
      onRecordingComplete?.(blob, duration);

      cleanup();
      
      setRecordingState({
        isRecording: false,
        isPaused: false,
        duration: 0,
        audioLevel: 0,
        chunks: [],
        error: null,
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to stop recording';
      setRecordingState(prev => ({ ...prev, error: errorMessage }));
      onError?.(error instanceof Error ? error : new Error(errorMessage));
    }
  }, [onRecordingComplete, onError, cleanup]);

  const handleDownload = useCallback(() => {
    if (!lastRecording) return;

    const url = URL.createObjectURL(lastRecording.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recording-${new Date().toISOString().split('T')[0]}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [lastRecording]);

  if (!isSupported) {
    return (
      <Card className={cn('max-w-2xl mx-auto', className)}>
        <CardContent className="text-center py-8">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Audio Recording Not Supported
          </h3>
          <p className="text-gray-600">
            Your browser doesn&apos;t support audio recording. Please try using a modern browser like Chrome, Firefox, or Safari.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn('max-w-2xl mx-auto', className)}>
      <CardHeader>
        <CardTitle className="text-center">Audio Recorder</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Permission Error */}
        {permissionDenied && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span className="font-medium">Microphone Access Denied</span>
            </div>
            <p className="text-sm text-red-600 mt-1">
              Please allow microphone access and try again. Check your browser settings if the permission prompt doesn&apos;t appear.
            </p>
          </div>
        )}

        {/* General Error */}
        {recordingState.error && !permissionDenied && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span className="font-medium">Recording Error</span>
            </div>
            <p className="text-sm text-red-600 mt-1">{recordingState.error}</p>
          </div>
        )}

        {/* Recording Interface */}
        <div className="flex items-center justify-center space-x-8">
          {/* Level Meter */}
          <div className="flex flex-col items-center space-y-2">
            <span className="text-sm font-medium text-gray-700">Level</span>
            <LevelMeter
              level={recordingState.audioLevel}
              isRecording={recordingState.isRecording && !recordingState.isPaused}
              className="h-32"
            />
          </div>

          {/* Recording Controls */}
          <RecordingControls
            isRecording={recordingState.isRecording}
            isPaused={recordingState.isPaused}
            duration={recordingState.duration}
            onStart={handleStart}
            onPause={handlePause}
            onResume={handleResume}
            onStop={handleStop}
            disabled={!!recordingState.error}
          />

          {/* Multi-bar Level Meter */}
          <div className="flex flex-col items-center space-y-2">
            <span className="text-sm font-medium text-gray-700">Spectrum</span>
            <MultiLevelMeter
              level={recordingState.audioLevel}
              isRecording={recordingState.isRecording && !recordingState.isPaused}
              bars={12}
              className="h-32"
            />
          </div>
        </div>

        {/* Last Recording Actions */}
        {lastRecording && !recordingState.isRecording && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-green-800">Recording Complete</h4>
                <p className="text-sm text-green-600">
                  Duration: {Math.round(lastRecording.duration)}s • 
                  Size: {(lastRecording.blob.size / 1024 / 1024).toFixed(2)}MB
                </p>
              </div>
              <div className="flex space-x-2">
                <Button
                  onClick={handleDownload}
                  variant="outline"
                  size="sm"
                  className="text-green-700 border-green-300 hover:bg-green-100"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                {autoUpload && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-green-700 border-green-300 hover:bg-green-100"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Recording Stats */}
        {recordingState.isRecording && (
          <div className="grid grid-cols-3 gap-4 text-center text-sm">
            <div>
              <div className="font-medium text-gray-900">{recordingState.chunks.length}</div>
              <div className="text-gray-500">Chunks</div>
            </div>
            <div>
              <div className="font-medium text-gray-900">{Math.round(recordingState.audioLevel)}%</div>
              <div className="text-gray-500">Level</div>
            </div>
            <div>
              <div className="font-medium text-gray-900">
                {(recordingState.chunks.reduce((sum, chunk) => sum + chunk.size, 0) / 1024 / 1024).toFixed(1)}MB
              </div>
              <div className="text-gray-500">Size</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
