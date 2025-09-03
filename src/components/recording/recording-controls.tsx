// Recording controls component

'use client';

import { Play, Pause, Square, Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { formatDuration } from '@/lib/utils/timestamps';

interface RecordingControlsProps {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  disabled?: boolean;
  className?: string;
}

export function RecordingControls({
  isRecording,
  isPaused,
  duration,
  onStart,
  onPause,
  onResume,
  onStop,
  disabled = false,
  className,
}: RecordingControlsProps) {
  const handleMainAction = () => {
    if (!isRecording) {
      onStart();
    } else if (isPaused) {
      onResume();
    } else {
      onPause();
    }
  };

  const getMainButtonIcon = () => {
    if (!isRecording) {
      return <Mic className="w-6 h-6" />;
    }
    if (isPaused) {
      return <Play className="w-6 h-6" />;
    }
    return <Pause className="w-6 h-6" />;
  };

  const getMainButtonText = () => {
    if (!isRecording) return 'Start Recording';
    if (isPaused) return 'Resume';
    return 'Pause';
  };

  const getMainButtonVariant = () => {
    if (!isRecording) return 'default';
    if (isPaused) return 'secondary';
    return 'outline';
  };

  return (
    <div className={cn('flex flex-col items-center space-y-4', className)}>
      {/* Duration Display */}
      <div className="text-center">
        <div className={cn(
          'text-3xl font-mono font-bold',
          isRecording && !isPaused ? 'text-red-600 animate-pulse' : 'text-gray-700',
          duration > 40 && 'text-orange-600',
          duration > 45 && 'text-red-600'
        )}>
          {formatDuration(duration)}
        </div>
        <div className="text-sm mt-1">
          {!isRecording && <span className="text-gray-500">Ready to record</span>}
          {isRecording && !isPaused && (
            <span className={cn(
              duration > 40 ? 'text-orange-600' : 'text-gray-500',
              duration > 45 && 'text-red-600 font-semibold'
            )}>
              {duration > 45 ? 'Recording too long! Please stop.' : 
               duration > 40 ? 'Approaching limit (45s max)' : 
               'Recording...'}
            </span>
          )}
          {isRecording && isPaused && <span className="text-gray-500">Paused</span>}
        </div>
        {duration > 40 && (
          <div className="text-xs text-orange-600 mt-1">
            Max recording length: 45 seconds
          </div>
        )}
      </div>

      {/* Control Buttons */}
      <div className="flex items-center space-x-4">
        {/* Main Action Button */}
        <Button
          onClick={handleMainAction}
          disabled={disabled}
          variant={getMainButtonVariant()}
          size="lg"
          className={cn(
            'w-16 h-16 rounded-full transition-all duration-200',
            isRecording && !isPaused && 'bg-red-600 hover:bg-red-700 text-white animate-pulse-record'
          )}
        >
          {getMainButtonIcon()}
        </Button>

        {/* Stop Button */}
        {isRecording && (
          <Button
            onClick={onStop}
            disabled={disabled}
            variant="destructive"
            size="lg"
            className="w-16 h-16 rounded-full"
          >
            <Square className="w-6 h-6" />
          </Button>
        )}
      </div>

      {/* Status Indicators */}
      <div className="flex items-center space-x-4">
        {/* Recording Indicator */}
        <div className={cn(
          'flex items-center space-x-2 px-3 py-1 rounded-full text-sm',
          isRecording 
            ? 'bg-red-100 text-red-700' 
            : 'bg-gray-100 text-gray-600'
        )}>
          {isRecording ? (
            <MicOff className="w-4 h-4" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
          <span>
            {isRecording ? 'Live' : 'Ready'}
          </span>
        </div>

        {/* Quality Indicator */}
        <div className="flex items-center space-x-1">
          <div className="w-2 h-2 rounded-full bg-green-500"></div>
          <span className="text-xs text-gray-500">High Quality</span>
        </div>
      </div>

      {/* Help Text */}
      {!isRecording && (
        <div className="text-center text-sm text-gray-500 max-w-md">
          <p>Click the microphone to start recording. Make sure to allow microphone access when prompted.</p>
        </div>
      )}
    </div>
  );
}
