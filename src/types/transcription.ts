// Transcription and speech-to-text types

export interface TranscriptionSegment {
  text: string;
  startTime: number; // seconds
  endTime: number; // seconds
  isFinal: boolean;
  confidence?: number; // 0-1
}

export interface TranscriptionResult {
  segments: TranscriptionSegment[];
  fullText: string;
  duration: number;
  language?: string;
  confidence: number;
}

export interface TranscriptionState {
  isTranscribing: boolean;
  segments: TranscriptionSegment[];
  partialText: string;
  finalText: string;
  error: string | null;
}

export interface TranscriptionConfig {
  language?: string;
  enablePartialResults?: boolean;
  enableWordTimestamps?: boolean;
  model?: string;
  sampleRate?: number;
  useAsyncTranscription?: boolean; // Whether to use async transcription for longer audio
  asyncThresholdSeconds?: number; // Switch to async for audio longer than this
}

export interface TranscriptionProgress {
  status: 'idle' | 'uploading' | 'processing' | 'completed' | 'error';
  progress: number; // 0-100
  currentText: string;
  error?: string;
}

export interface StreamingTranscriptionResponse {
  type: 'partial' | 'final' | 'error';
  segment?: TranscriptionSegment;
  error?: string;
}

export interface TextChunk {
  content: string;
  startTime: number;
  endTime: number;
  chunkIndex: number;
  tokenCount: number;
  overlapWithPrevious: string;
  overlapWithNext: string;
}

export interface ChunkingConfig {
  maxTokens: number; // 300-800
  overlapPercentage: number; // 15-20%
  preserveSentences: boolean;
  minChunkSize: number;
}
