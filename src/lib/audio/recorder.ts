// MediaRecorder wrapper class with browser compatibility

import type { AudioRecorderConfig, RecordingState, AudioProcessor } from '@/types/audio';

export class AudioRecorder implements AudioProcessor {
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private isRecording = false;
  private isPaused = false;
  private startTime = 0;
  private pausedTime = 0;
  private finalDuration = 0;
  private config: AudioRecorderConfig;

  // Event handlers
  public onDataAvailable?: (chunk: Blob) => void;
  public onStateChange?: (state: RecordingState) => void;
  public onError?: (error: Error) => void;

  constructor(config: Partial<AudioRecorderConfig> = {}) {
    this.config = {
      mimeType: this.getSupportedMimeType(),
      timeslice: 1000, // 1 second chunks for streaming
      audioBitsPerSecond: 128000,
      sampleRate: 44100,
      ...config,
    };
  }

  private getSupportedMimeType(): string {
    // Check browser compatibility for audio formats
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/wav',
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }

    // Fallback to browser default
    return '';
  }

  async start(): Promise<void> {
    try {
      // Request microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: this.config.sampleRate,
          channelCount: 1, // Mono for better transcription
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // Set up audio analysis for level meter
      this.setupAudioAnalysis();

      // Configure MediaRecorder
      const options: MediaRecorderOptions = {
        mimeType: this.config.mimeType,
      };

      if (this.config.audioBitsPerSecond) {
        options.audioBitsPerSecond = this.config.audioBitsPerSecond;
      }

      this.mediaRecorder = new MediaRecorder(this.stream, options);

      // Set up event handlers
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.chunks.push(event.data);
          this.onDataAvailable?.(event.data);
        }
      };

      this.mediaRecorder.onstart = () => {
        this.isRecording = true;
        this.startTime = Date.now();
        this.finalDuration = 0; // Reset final duration for new recording
        this.emitStateChange();
      };

      this.mediaRecorder.onpause = () => {
        this.isPaused = true;
        this.pausedTime = Date.now();
        this.emitStateChange();
      };

      this.mediaRecorder.onresume = () => {
        this.isPaused = false;
        this.emitStateChange();
      };

      this.mediaRecorder.onstop = () => {
        this.isRecording = false;
        this.isPaused = false;
        this.emitStateChange();
      };

      this.mediaRecorder.onerror = (event) => {
        const error = new Error(`MediaRecorder error: ${event.error?.message || 'Unknown error'}`);
        this.onError?.(error);
      };

      // Start recording with timeslice for streaming chunks
      this.mediaRecorder.start(this.config.timeslice);
      this.chunks = []; // Reset chunks array

    } catch (error) {
      const recordingError = new Error(`Failed to start recording: ${error instanceof Error ? error.message : 'Unknown error'}`);
      this.onError?.(recordingError);
      throw recordingError;
    }
  }

  private setupAudioAnalysis(): void {
    if (!this.stream) return;

    try {
      // Create audio context for level analysis
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.microphone = this.audioContext.createMediaStreamSource(this.stream);

      // Configure analyser
      this.analyser.fftSize = 512;
      this.analyser.minDecibels = -100;
      this.analyser.maxDecibels = -10;
      this.analyser.smoothingTimeConstant = 0.85;

      this.microphone.connect(this.analyser);
    } catch (error) {
      console.warn('Failed to set up audio analysis:', error);
    }
  }

  pause(): void {
    if (this.mediaRecorder && this.isRecording && !this.isPaused) {
      this.mediaRecorder.pause();
    }
  }

  resume(): void {
    if (this.mediaRecorder && this.isRecording && this.isPaused) {
      this.mediaRecorder.resume();
    }
  }

  async stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder || !this.isRecording) {
        reject(new Error('No active recording to stop'));
        return;
      }

      // Calculate duration before stopping
      const finalDuration = this.getDuration();

      this.mediaRecorder.onstop = () => {
        try {
          const blob = new Blob(this.chunks, { type: this.config.mimeType });
          this.finalDuration = finalDuration; // Store the final duration
          this.cleanup();
          resolve(blob);
        } catch (error) {
          reject(error);
        }
      };

      this.mediaRecorder.stop();
    });
  }

  getLevel(): number {
    if (!this.analyser) return 0;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < bufferLength; i++) {
      sum += dataArray[i];
    }

    // Normalize to 0-100 range
    const average = sum / bufferLength;
    return Math.min(100, Math.max(0, (average / 128) * 100));
  }

  getDuration(): number {
    if (!this.isRecording) {
      return this.finalDuration; // Return stored duration after recording stops
    }
    
    const currentTime = Date.now();
    if (this.isPaused && this.pausedTime > 0) {
      return (this.pausedTime - this.startTime) / 1000;
    }
    
    return (currentTime - this.startTime) / 1000;
  }

  cleanup(): void {
    // Stop all tracks
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    // Close audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }

    // Clean up references
    this.analyser = null;
    this.microphone = null;
    this.mediaRecorder = null;
    this.chunks = [];
    this.isRecording = false;
    this.isPaused = false;
  }

  private emitStateChange(): void {
    const state: RecordingState = {
      isRecording: this.isRecording,
      isPaused: this.isPaused,
      duration: this.getDuration(),
      audioLevel: this.getLevel(),
      chunks: this.chunks,
      error: null,
    };
    
    this.onStateChange?.(state);
  }

  // Static method to check browser support
  static isSupported(): boolean {
    return !!(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      'getUserMedia' in navigator.mediaDevices &&
      typeof window !== 'undefined' &&
      'MediaRecorder' in window
    );
  }

  static getSupportedMimeTypes(): string[] {
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/wav',
    ];

    return types.filter(type => MediaRecorder.isTypeSupported(type));
  }
}
