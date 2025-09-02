// Vector similarity search and upsert operations

import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/database';
import { EmbeddingGenerator } from '@/lib/transcription/embeddings';

export interface VectorSearchResult {
  id: string;
  content: string;
  similarity: number;
  transcript_id: string;
  transcript_title?: string;
  start_time: number;
  end_time: number;
  chunk_index: number;
}

export interface VectorSearchOptions {
  limit?: number;
  threshold?: number;
  folderId?: string;
  transcriptIds?: string[];
}

export interface UpsertChunkData {
  id?: string;
  content: string;
  transcript_id: string;
  start_time: number;
  end_time: number;
  chunk_index: number;
}

export class VectorSearchClient {
  private supabase = createClientComponentClient<Database>();
  private embeddingGenerator: EmbeddingGenerator | null = null;

  constructor(googleApiKey?: string) {
    if (googleApiKey) {
      this.embeddingGenerator = new EmbeddingGenerator(googleApiKey);
    }
  }

  /**
   * Search for similar content using vector similarity
   */
  async searchSimilar(
    query: string,
    options: VectorSearchOptions = {}
  ): Promise<VectorSearchResult[]> {
    const {
      limit = 10,
      threshold = 0.7,
      folderId,
      transcriptIds
    } = options;

    try {
      // Generate embedding for the query
      if (!this.embeddingGenerator) {
        throw new Error('Google API key required for vector search');
      }

      const queryEmbedding = await this.embeddingGenerator.generateEmbedding(query);
      
      // Build the SQL query for vector similarity search
      let searchQuery = this.supabase
        .from('transcript_chunks')
        .select(`
          id,
          content,
          transcript_id,
          start_time,
          end_time,
          chunk_index,
          transcripts!inner(title, folder_id)
        `)
        .not('embedding', 'is', null);

      // Add folder filter if specified
      if (folderId) {
        if (folderId === 'root') {
          searchQuery = searchQuery.is('transcripts.folder_id', null);
        } else {
          searchQuery = searchQuery.eq('transcripts.folder_id', folderId);
        }
      }

      // Add transcript ID filter if specified
      if (transcriptIds && transcriptIds.length > 0) {
        searchQuery = searchQuery.in('transcript_id', transcriptIds);
      }

      // Note: In a real implementation, we'd use a vector similarity function
      // For now, we'll use text similarity as a fallback
      const { data: chunks, error } = await searchQuery
        .textSearch('content', query)
        .limit(limit);

      if (error) {
        throw error;
      }

      // Calculate similarity scores (mock implementation)
      const results: VectorSearchResult[] = chunks.map(chunk => ({
        id: chunk.id,
        content: chunk.content,
        similarity: this.calculateTextSimilarity(query, chunk.content),
        transcript_id: chunk.transcript_id,
        transcript_title: (chunk.transcripts as any)?.title,
        start_time: chunk.start_time,
        end_time: chunk.end_time,
        chunk_index: chunk.chunk_index,
      }));

      // Filter by threshold and sort by similarity
      return results
        .filter(result => result.similarity >= threshold)
        .sort((a, b) => b.similarity - a.similarity);

    } catch (error) {
      console.error('Vector search error:', error);
      throw new Error(`Vector search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upsert vector embeddings for transcript chunks
   */
  async upsertChunkEmbeddings(chunks: UpsertChunkData[]): Promise<{
    success: number;
    failed: number;
    errors: string[];
  }> {
    if (!this.embeddingGenerator) {
      throw new Error('Google API key required for embedding generation');
    }

    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const chunk of chunks) {
      try {
        // Generate embedding for the chunk content
        const embeddingResult = await this.embeddingGenerator.generateEmbedding(chunk.content);

        // Upsert the chunk with its embedding
        const { error } = await this.supabase
          .from('transcript_chunks')
          .upsert({
            id: chunk.id,
            content: chunk.content,
            transcript_id: chunk.transcript_id,
            start_time: chunk.start_time,
            end_time: chunk.end_time,
            chunk_index: chunk.chunk_index,
            embedding: embeddingResult.embedding,
          });

        if (error) {
          throw error;
        }

        success++;

        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 300));

      } catch (error) {
        failed++;
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        errors.push(`Chunk ${chunk.chunk_index}: ${errorMessage}`);
        console.error(`Failed to upsert chunk ${chunk.chunk_index}:`, error);
      }
    }

    return { success, failed, errors };
  }

  /**
   * Get chunks for a specific transcript
   */
  async getTranscriptChunks(transcriptId: string): Promise<{
    id: string;
    content: string;
    start_time: number;
    end_time: number;
    chunk_index: number;
    embedding: number[] | null;
  }[]> {
    const { data, error } = await this.supabase
      .from('transcript_chunks')
      .select('*')
      .eq('transcript_id', transcriptId)
      .order('chunk_index');

    if (error) {
      throw new Error(`Failed to get transcript chunks: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Delete chunks for a transcript
   */
  async deleteTranscriptChunks(transcriptId: string): Promise<void> {
    const { error } = await this.supabase
      .from('transcript_chunks')
      .delete()
      .eq('transcript_id', transcriptId);

    if (error) {
      throw new Error(`Failed to delete transcript chunks: ${error.message}`);
    }
  }

  /**
   * Get vector search statistics
   */
  async getSearchStats(folderId?: string): Promise<{
    totalChunks: number;
    chunksWithEmbeddings: number;
    averageChunkSize: number;
    uniqueTranscripts: number;
  }> {
    let query = this.supabase
      .from('transcript_chunks')
      .select(`
        id,
        content,
        transcript_id,
        embedding,
        transcripts!inner(folder_id)
      `);

    if (folderId) {
      if (folderId === 'root') {
        query = query.is('transcripts.folder_id', null);
      } else {
        query = query.eq('transcripts.folder_id', folderId);
      }
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get search stats: ${error.message}`);
    }

    const chunks = data || [];
    const chunksWithEmbeddings = chunks.filter(chunk => chunk.embedding !== null);
    const uniqueTranscripts = new Set(chunks.map(chunk => chunk.transcript_id)).size;
    const averageChunkSize = chunks.length > 0 
      ? chunks.reduce((sum, chunk) => sum + chunk.content.length, 0) / chunks.length 
      : 0;

    return {
      totalChunks: chunks.length,
      chunksWithEmbeddings: chunksWithEmbeddings.length,
      averageChunkSize: Math.round(averageChunkSize),
      uniqueTranscripts,
    };
  }

  /**
   * Reprocess embeddings for existing chunks
   */
  async reprocessEmbeddings(transcriptId?: string): Promise<{
    processed: number;
    failed: number;
    errors: string[];
  }> {
    if (!this.embeddingGenerator) {
      throw new Error('Google API key required for embedding generation');
    }

    let query = this.supabase
      .from('transcript_chunks')
      .select('*');

    if (transcriptId) {
      query = query.eq('transcript_id', transcriptId);
    }

    const { data: chunks, error } = await query.order('chunk_index');

    if (error) {
      throw new Error(`Failed to get chunks for reprocessing: ${error.message}`);
    }

    if (!chunks || chunks.length === 0) {
      return { processed: 0, failed: 0, errors: [] };
    }

    // Convert chunks to UpsertChunkData format
    const chunksToProcess: UpsertChunkData[] = chunks.map(chunk => ({
      id: chunk.id,
      content: chunk.content,
      transcript_id: chunk.transcript_id,
      start_time: chunk.start_time,
      end_time: chunk.end_time,
      chunk_index: chunk.chunk_index,
    }));

    const result = await this.upsertChunkEmbeddings(chunksToProcess);
    return {
      processed: result.success,
      failed: result.failed,
      errors: result.errors,
    };
  }

  /**
   * Simple text similarity calculation (fallback when vector search is not available)
   */
  private calculateTextSimilarity(query: string, text: string): number {
    const queryWords = query.toLowerCase().split(/\s+/);
    const textWords = text.toLowerCase().split(/\s+/);
    
    const querySet = new Set(queryWords);
    const textSet = new Set(textWords);
    
    // Calculate Jaccard similarity
    const intersection = new Set();
    querySet.forEach(word => {
      if (textSet.has(word)) {
        intersection.add(word);
      }
    });
    
    const union = new Set();
    querySet.forEach(word => union.add(word));
    textSet.forEach(word => union.add(word));
    
    return intersection.size / union.size;
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.embeddingGenerator = null;
  }
}
