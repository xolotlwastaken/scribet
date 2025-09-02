// Audio chunk processing for streaming to transcription API

import type { AudioChunk } from '@/types/audio';

export class AudioStreamProcessor {
  private chunks: AudioChunk[] = [];
  private sequenceNumber = 0;

  // Event handlers
  public onChunkReady?: (chunk: AudioChunk) => void;
  public onError?: (error: Error) => void;

  constructor(
    private maxChunkSize: number = 1024 * 1024, // 1MB default
    private maxChunkDuration: number = 3000 // 3 seconds default
  ) {}

  processChunk(blob: Blob): void {
    try {
      const chunk: AudioChunk = {
        blob,
        timestamp: Date.now(),
        duration: this.maxChunkDuration / 1000, // Convert to seconds
        sequenceNumber: this.sequenceNumber++,
      };

      // Check if chunk is within size limits
      if (blob.size > this.maxChunkSize) {
        this.onError?.(new Error(`Chunk size ${blob.size} exceeds maximum ${this.maxChunkSize}`));
        return;
      }

      this.chunks.push(chunk);
      this.onChunkReady?.(chunk);

    } catch (error) {
      this.onError?.(error instanceof Error ? error : new Error('Unknown chunk processing error'));
    }
  }

  // Convert blob to base64 for API transmission
  static async blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data URL prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Failed to convert blob to base64'));
      reader.readAsDataURL(blob);
    });
  }

  // Convert blob to array buffer for processing
  static async blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(new Error('Failed to convert blob to array buffer'));
      reader.readAsArrayBuffer(blob);
    });
  }

  // Combine multiple chunks into a single blob
  static combineChunks(chunks: AudioChunk[], mimeType: string): Blob {
    const blobs = chunks.map(chunk => chunk.blob);
    return new Blob(blobs, { type: mimeType });
  }

  // Get processing statistics
  getStats(): {
    totalChunks: number;
    totalSize: number;
    totalDuration: number;
    averageChunkSize: number;
  } {
    const totalSize = this.chunks.reduce((sum, chunk) => sum + chunk.blob.size, 0);
    const totalDuration = this.chunks.reduce((sum, chunk) => sum + chunk.duration, 0);
    
    return {
      totalChunks: this.chunks.length,
      totalSize,
      totalDuration,
      averageChunkSize: this.chunks.length > 0 ? totalSize / this.chunks.length : 0,
    };
  }

  // Clear processed chunks
  clearChunks(): void {
    this.chunks = [];
    this.sequenceNumber = 0;
  }

  // Get all chunks
  getChunks(): AudioChunk[] {
    return [...this.chunks];
  }

  // Validate audio format for transcription
  static validateAudioFormat(blob: Blob): { isValid: boolean; reason?: string } {
    const supportedTypes = [
      'audio/webm',
      'audio/mp4',
      'audio/wav',
      'audio/ogg',
    ];

    if (!blob.type) {
      return { isValid: false, reason: 'No MIME type specified' };
    }

    const isSupported = supportedTypes.some(type => blob.type.includes(type));
    if (!isSupported) {
      return { isValid: false, reason: `Unsupported audio format: ${blob.type}` };
    }

    if (blob.size === 0) {
      return { isValid: false, reason: 'Empty audio file' };
    }

    if (blob.size > 25 * 1024 * 1024) { // 25MB limit for most APIs
      return { isValid: false, reason: 'Audio file too large (>25MB)' };
    }

    return { isValid: true };
  }
}
