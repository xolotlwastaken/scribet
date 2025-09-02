// Audio recording and processing types

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number; // in seconds
  audioLevel: number; // 0-100
  chunks: Blob[];
  error: string | null;
}

export interface AudioRecorderConfig {
  mimeType: string;
  timeslice: number; // milliseconds
  audioBitsPerSecond?: number;
  sampleRate?: number;
}

export interface AudioLevelData {
  level: number; // 0-100
  peak: number; // 0-100
  timestamp: number;
}

export interface AudioChunk {
  blob: Blob;
  timestamp: number;
  duration: number;
  sequenceNumber: number;
}

export interface AudioProcessor {
  start(): Promise<void>;
  stop(): Promise<Blob>;
  pause(): void;
  resume(): void;
  getLevel(): number;
  cleanup(): void;
}

export interface MediaRecorderSupport {
  isSupported: boolean;
  supportedMimeTypes: string[];
  preferredMimeType: string;
}
