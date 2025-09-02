// Real-time audio level analysis for visualization

export class AudioLevelAnalyzer {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private animationId: number | null = null;
  private isAnalyzing = false;

  // Callbacks
  public onLevelUpdate?: (level: number, peak: number) => void;

  constructor(private stream: MediaStream) {
    this.setupAnalyzer();
  }

  private setupAnalyzer(): void {
    try {
      // Create audio context
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create analyzer node
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.minDecibels = -100;
      this.analyser.maxDecibels = -10;
      this.analyser.smoothingTimeConstant = 0.85;

      // Connect stream to analyzer
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);

    } catch (error) {
      console.error('Failed to setup audio analyzer:', error);
    }
  }

  start(): void {
    if (!this.analyser || this.isAnalyzing) return;
    
    this.isAnalyzing = true;
    this.analyze();
  }

  stop(): void {
    this.isAnalyzing = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private analyze(): void {
    if (!this.isAnalyzing || !this.analyser) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    this.analyser.getByteFrequencyData(dataArray);

    // Calculate average level
    let sum = 0;
    let peak = 0;
    
    for (let i = 0; i < bufferLength; i++) {
      sum += dataArray[i];
      peak = Math.max(peak, dataArray[i]);
    }

    const averageLevel = sum / bufferLength;
    
    // Normalize to 0-100 range
    const normalizedLevel = Math.min(100, Math.max(0, (averageLevel / 128) * 100));
    const normalizedPeak = Math.min(100, Math.max(0, (peak / 255) * 100));

    // Emit update
    this.onLevelUpdate?.(normalizedLevel, normalizedPeak);

    // Continue analyzing
    this.animationId = requestAnimationFrame(() => this.analyze());
  }

  cleanup(): void {
    this.stop();
    
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
    
    this.audioContext = null;
    this.analyser = null;
    this.source = null;
  }

  // Get current level without continuous monitoring
  getCurrentLevel(): { level: number; peak: number } {
    if (!this.analyser) return { level: 0, peak: 0 };

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    this.analyser.getByteFrequencyData(dataArray);

    let sum = 0;
    let peak = 0;
    
    for (let i = 0; i < bufferLength; i++) {
      sum += dataArray[i];
      peak = Math.max(peak, dataArray[i]);
    }

    const averageLevel = sum / bufferLength;
    const normalizedLevel = Math.min(100, Math.max(0, (averageLevel / 128) * 100));
    const normalizedPeak = Math.min(100, Math.max(0, (peak / 255) * 100));

    return { level: normalizedLevel, peak: normalizedPeak };
  }
}
