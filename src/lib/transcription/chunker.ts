// Text chunking utility for transcripts

import type { Database } from '@/types/database';

export interface TextChunk {
  content: string;
  startTime: number;
  endTime: number;
  chunkIndex: number;
  wordCount: number;
  characterCount: number;
}

export interface ChunkingConfig {
  maxTokens?: number; // Maximum tokens per chunk (default: 500)
  overlapPercentage?: number; // Overlap between chunks (default: 0.2)
  preserveSentences?: boolean; // Preserve sentence boundaries (default: true)
  minChunkSize?: number; // Minimum chunk size in characters (default: 100)
}

export class TextChunker {
  private config: Required<ChunkingConfig>;

  constructor(config: ChunkingConfig = {}) {
    this.config = {
      maxTokens: config.maxTokens ?? 500,
      overlapPercentage: config.overlapPercentage ?? 0.2,
      preserveSentences: config.preserveSentences ?? true,
      minChunkSize: config.minChunkSize ?? 100,
    };
  }

  /**
   * Split text into overlapping chunks suitable for vector embedding
   */
  chunkText(text: string, totalDuration: number = 0): TextChunk[] {
    if (!text.trim()) {
      return [];
    }

    const chunks: TextChunk[] = [];
    
    if (this.config.preserveSentences) {
      return this.chunkBySentences(text, totalDuration);
    } else {
      return this.chunkByTokens(text, totalDuration);
    }
  }

  private chunkBySentences(text: string, totalDuration: number): TextChunk[] {
    // Split into sentences using multiple delimiters
    const sentences = text
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (sentences.length === 0) {
      return [];
    }

    const chunks: TextChunk[] = [];
    const avgTimePerSentence = totalDuration / sentences.length;
    
    let currentChunk = '';
    let chunkIndex = 0;
    let currentStartTime = 0;
    let sentenceIndex = 0;

    for (const sentence of sentences) {
      const potentialChunk = currentChunk + (currentChunk ? '. ' : '') + sentence;
      const estimatedTokens = this.estimateTokens(potentialChunk);

      // Check if adding this sentence would exceed the token limit
      if (estimatedTokens >= this.config.maxTokens && currentChunk.length >= this.config.minChunkSize) {
        // Create chunk from current content
        const endTime = currentStartTime + (sentenceIndex * avgTimePerSentence);
        chunks.push(this.createChunk(currentChunk, currentStartTime, endTime, chunkIndex));

        // Calculate overlap for next chunk
        const overlapContent = this.calculateSentenceOverlap(currentChunk);
        const overlapSentences = overlapContent ? overlapContent.split(/[.!?]+/).length - 1 : 0;
        
        // Start new chunk with overlap
        currentChunk = overlapContent + (overlapContent ? '. ' : '') + sentence;
        chunkIndex++;
        currentStartTime = Math.max(0, endTime - (overlapSentences * avgTimePerSentence));
      } else {
        currentChunk = potentialChunk;
      }

      sentenceIndex++;
    }

    // Add the final chunk if it has content
    if (currentChunk.trim().length >= this.config.minChunkSize) {
      const endTime = totalDuration;
      chunks.push(this.createChunk(currentChunk, currentStartTime, endTime, chunkIndex));
    }

    return chunks;
  }

  private chunkByTokens(text: string, totalDuration: number): TextChunk[] {
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const chunks: TextChunk[] = [];
    
    if (words.length === 0) {
      return [];
    }

    const avgTimePerWord = totalDuration / words.length;
    const wordsPerChunk = Math.floor(this.config.maxTokens * 0.75); // Rough token-to-word ratio
    const overlapWords = Math.floor(wordsPerChunk * this.config.overlapPercentage);

    let chunkIndex = 0;
    let startWordIndex = 0;

    while (startWordIndex < words.length) {
      const endWordIndex = Math.min(startWordIndex + wordsPerChunk, words.length);
      const chunkWords = words.slice(startWordIndex, endWordIndex);
      const chunkText = chunkWords.join(' ');

      if (chunkText.length >= this.config.minChunkSize) {
        const startTime = startWordIndex * avgTimePerWord;
        const endTime = endWordIndex * avgTimePerWord;
        
        chunks.push(this.createChunk(chunkText, startTime, endTime, chunkIndex));
        chunkIndex++;
      }

      // Move to next chunk with overlap
      startWordIndex = endWordIndex - overlapWords;
      
      // Prevent infinite loop
      if (startWordIndex >= endWordIndex) {
        break;
      }
    }

    return chunks;
  }

  private createChunk(
    content: string, 
    startTime: number, 
    endTime: number, 
    chunkIndex: number
  ): TextChunk {
    const trimmedContent = content.trim();
    return {
      content: trimmedContent,
      startTime: Math.max(0, startTime),
      endTime,
      chunkIndex,
      wordCount: trimmedContent.split(/\s+/).length,
      characterCount: trimmedContent.length,
    };
  }

  private calculateSentenceOverlap(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const overlapCount = Math.ceil(sentences.length * this.config.overlapPercentage);
    
    if (overlapCount === 0 || sentences.length === 0) {
      return '';
    }

    return sentences.slice(-overlapCount).join('. ');
  }

  private estimateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 0.75 words for English
    // This is a simplified estimation; in production, use a proper tokenizer
    const wordCount = text.split(/\s+/).length;
    return Math.ceil(wordCount * 0.75);
  }

  /**
   * Validate chunks for quality and consistency
   */
  validateChunks(chunks: TextChunk[]): {
    isValid: boolean;
    issues: string[];
    suggestions: string[];
  } {
    const issues: string[] = [];
    const suggestions: string[] = [];

    // Check for empty chunks
    const emptyChunks = chunks.filter(c => c.content.trim().length === 0);
    if (emptyChunks.length > 0) {
      issues.push(`Found ${emptyChunks.length} empty chunks`);
    }

    // Check for chunks that are too small
    const smallChunks = chunks.filter(c => c.content.length < this.config.minChunkSize);
    if (smallChunks.length > 0) {
      issues.push(`Found ${smallChunks.length} chunks smaller than ${this.config.minChunkSize} characters`);
      suggestions.push('Consider lowering minChunkSize or merging small chunks');
    }

    // Check for chunks that are too large
    const largeChunks = chunks.filter(c => this.estimateTokens(c.content) > this.config.maxTokens);
    if (largeChunks.length > 0) {
      issues.push(`Found ${largeChunks.length} chunks exceeding ${this.config.maxTokens} tokens`);
      suggestions.push('Consider lowering maxTokens or improving sentence splitting');
    }

    // Check for proper overlap
    if (chunks.length > 1) {
      let hasOverlap = false;
      for (let i = 1; i < chunks.length; i++) {
        const prevChunk = chunks[i - 1].content;
        const currentChunk = chunks[i].content;
        
        // Simple overlap detection
        const prevWords = prevChunk.split(/\s+/).slice(-10);
        const currentWords = currentChunk.split(/\s+/).slice(0, 10);
        
        const commonWords = prevWords.filter(word => 
          currentWords.includes(word) && word.length > 3
        );
        
        if (commonWords.length > 0) {
          hasOverlap = true;
          break;
        }
      }
      
      if (!hasOverlap) {
        suggestions.push('Consider increasing overlap percentage for better context preservation');
      }
    }

    // Check timing consistency
    for (let i = 1; i < chunks.length; i++) {
      if (chunks[i].startTime < chunks[i - 1].startTime) {
        issues.push(`Chunk ${i} has start time before previous chunk`);
      }
      if (chunks[i].startTime >= chunks[i].endTime) {
        issues.push(`Chunk ${i} has invalid time range`);
      }
    }

    return {
      isValid: issues.length === 0,
      issues,
      suggestions,
    };
  }

  /**
   * Get statistics about the chunking result
   */
  getChunkingStats(chunks: TextChunk[]): {
    totalChunks: number;
    avgChunkSize: number;
    avgTokens: number;
    totalTokens: number;
    minChunkSize: number;
    maxChunkSize: number;
    avgOverlap: number;
  } {
    if (chunks.length === 0) {
      return {
        totalChunks: 0,
        avgChunkSize: 0,
        avgTokens: 0,
        totalTokens: 0,
        minChunkSize: 0,
        maxChunkSize: 0,
        avgOverlap: 0,
      };
    }

    const chunkSizes = chunks.map(c => c.content.length);
    const tokenCounts = chunks.map(c => this.estimateTokens(c.content));

    // Calculate average overlap
    let totalOverlap = 0;
    for (let i = 1; i < chunks.length; i++) {
      const prevWords = chunks[i - 1].content.split(/\s+/).slice(-20);
      const currentWords = chunks[i].content.split(/\s+/).slice(0, 20);
      const commonWords = prevWords.filter(word => currentWords.includes(word));
      totalOverlap += commonWords.length;
    }
    const avgOverlap = chunks.length > 1 ? totalOverlap / (chunks.length - 1) : 0;

    return {
      totalChunks: chunks.length,
      avgChunkSize: chunkSizes.reduce((a, b) => a + b, 0) / chunks.length,
      avgTokens: tokenCounts.reduce((a, b) => a + b, 0) / chunks.length,
      totalTokens: tokenCounts.reduce((a, b) => a + b, 0),
      minChunkSize: Math.min(...chunkSizes),
      maxChunkSize: Math.max(...chunkSizes),
      avgOverlap,
    };
  }
}
