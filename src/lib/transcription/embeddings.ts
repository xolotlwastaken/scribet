// Google Gemini embeddings client

import { GoogleGenerativeAI } from '@google/generative-ai';

export interface EmbeddingConfig {
  model?: string;
  batchSize?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

export interface EmbeddingResult {
  embedding: number[];
  model: string;
  tokenCount: number;
}

export interface BatchEmbeddingResult {
  embeddings: EmbeddingResult[];
  totalTokens: number;
  failedTexts: string[];
}

export class EmbeddingGenerator {
  private genAI: GoogleGenerativeAI;
  private config: Required<EmbeddingConfig>;

  constructor(apiKey: string, config: EmbeddingConfig = {}) {
    if (!apiKey) {
      throw new Error('Google AI API key is required');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.config = {
      model: config.model ?? 'embedding-001',
      batchSize: config.batchSize ?? 10,
      retryAttempts: config.retryAttempts ?? 3,
      retryDelay: config.retryDelay ?? 1000,
    };
  }

  /**
   * Generate embedding for a single text
   */
  async generateEmbedding(text: string): Promise<EmbeddingResult> {
    if (!text.trim()) {
      throw new Error('Text cannot be empty');
    }

    const model = this.genAI.getGenerativeModel({ model: this.config.model });

    for (let attempt = 1; attempt <= this.config.retryAttempts; attempt++) {
      try {
        const result = await model.embedContent(text);
        
        if (!result.embedding || !result.embedding.values) {
          throw new Error('No embedding returned from API');
        }

        return {
          embedding: result.embedding.values,
          model: this.config.model,
          tokenCount: this.estimateTokenCount(text),
        };

      } catch (error) {
        console.error(`Embedding attempt ${attempt} failed:`, error);
        
        if (attempt === this.config.retryAttempts) {
          throw new Error(`Failed to generate embedding after ${this.config.retryAttempts} attempts: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }

        // Exponential backoff
        await this.delay(this.config.retryDelay * Math.pow(2, attempt - 1));
      }
    }

    throw new Error('Failed to generate embedding');
  }

  /**
   * Generate embeddings for multiple texts with batching and rate limiting
   */
  async generateBatchEmbeddings(texts: string[]): Promise<BatchEmbeddingResult> {
    if (!texts.length) {
      return {
        embeddings: [],
        totalTokens: 0,
        failedTexts: [],
      };
    }

    const embeddings: EmbeddingResult[] = [];
    const failedTexts: string[] = [];
    let totalTokens = 0;

    // Process in batches to respect rate limits
    for (let i = 0; i < texts.length; i += this.config.batchSize) {
      const batch = texts.slice(i, i + this.config.batchSize);
      console.log(`Processing embedding batch ${Math.floor(i / this.config.batchSize) + 1}/${Math.ceil(texts.length / this.config.batchSize)}`);

      // Process batch with delay between requests
      for (let j = 0; j < batch.length; j++) {
        const text = batch[j];
        
        try {
          const result = await this.generateEmbedding(text);
          embeddings.push(result);
          totalTokens += result.tokenCount;

          // Add delay between requests to respect rate limits
          if (j < batch.length - 1) {
            await this.delay(200); // 200ms between requests
          }

        } catch (error) {
          console.error(`Failed to generate embedding for text: ${text.substring(0, 100)}...`, error);
          failedTexts.push(text);
        }
      }

      // Add delay between batches
      if (i + this.config.batchSize < texts.length) {
        await this.delay(1000); // 1 second between batches
      }
    }

    return {
      embeddings,
      totalTokens,
      failedTexts,
    };
  }

  /**
   * Generate embeddings for transcript chunks
   */
  async generateChunkEmbeddings(
    chunks: Array<{
      id: string;
      content: string;
      transcript_id: string;
      chunk_index: number;
    }>
  ): Promise<Array<{
    id: string;
    embedding: number[];
    success: boolean;
    error?: string;
  }>> {
    const results = [];

    for (const chunk of chunks) {
      try {
        const embeddingResult = await this.generateEmbedding(chunk.content);
        results.push({
          id: chunk.id,
          embedding: embeddingResult.embedding,
          success: true,
        });

        // Add delay to respect rate limits
        await this.delay(300);

      } catch (error) {
        console.error(`Failed to generate embedding for chunk ${chunk.id}:`, error);
        results.push({
          id: chunk.id,
          embedding: [],
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * Validate embedding dimensions and quality
   */
  validateEmbedding(embedding: number[]): {
    isValid: boolean;
    issues: string[];
    dimensions: number;
    magnitude: number;
  } {
    const issues: string[] = [];

    // Check if embedding exists
    if (!embedding || !Array.isArray(embedding)) {
      issues.push('Embedding is not a valid array');
      return {
        isValid: false,
        issues,
        dimensions: 0,
        magnitude: 0,
      };
    }

    // Check dimensions (Google Gemini typically returns 768-dimensional embeddings)
    const expectedDimensions = 768;
    if (embedding.length !== expectedDimensions) {
      issues.push(`Expected ${expectedDimensions} dimensions, got ${embedding.length}`);
    }

    // Check for NaN or infinite values
    const invalidValues = embedding.filter(val => !isFinite(val));
    if (invalidValues.length > 0) {
      issues.push(`Found ${invalidValues.length} invalid values (NaN or Infinity)`);
    }

    // Calculate magnitude (should be normalized for good embeddings)
    const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    if (magnitude === 0) {
      issues.push('Embedding magnitude is zero');
    } else if (magnitude < 0.5 || magnitude > 2.0) {
      issues.push(`Unusual embedding magnitude: ${magnitude.toFixed(4)} (expected ~1.0)`);
    }

    // Check for all-zero embedding
    if (embedding.every(val => val === 0)) {
      issues.push('Embedding contains all zeros');
    }

    return {
      isValid: issues.length === 0,
      issues,
      dimensions: embedding.length,
      magnitude,
    };
  }

  /**
   * Compare two embeddings using cosine similarity
   */
  cosineSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embeddings must have the same dimensions');
    }

    let dotProduct = 0;
    let magnitude1 = 0;
    let magnitude2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      magnitude1 += embedding1[i] * embedding1[i];
      magnitude2 += embedding2[i] * embedding2[i];
    }

    magnitude1 = Math.sqrt(magnitude1);
    magnitude2 = Math.sqrt(magnitude2);

    if (magnitude1 === 0 || magnitude2 === 0) {
      return 0;
    }

    return dotProduct / (magnitude1 * magnitude2);
  }

  /**
   * Get embedding model information
   */
  getModelInfo(): {
    model: string;
    dimensions: number;
    maxTokens: number;
    costPer1kTokens: number;
  } {
    return {
      model: this.config.model,
      dimensions: 768, // Google Gemini embedding dimensions
      maxTokens: 2048, // Approximate max tokens per request
      costPer1kTokens: 0.00001, // Approximate cost (check current pricing)
    };
  }

  private estimateTokenCount(text: string): number {
    // Rough estimation: 1 token ≈ 0.75 words for English
    const wordCount = text.split(/\s+/).length;
    return Math.ceil(wordCount * 0.75);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
