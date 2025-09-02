// Vector search and embedding types

export interface VectorEmbedding {
  vector: number[];
  model: string;
  dimensions: number;
}

export interface VectorSearchResult {
  id: string;
  content: string;
  similarity: number;
  metadata: Record<string, any>;
}

export interface VectorSearchQuery {
  embedding: number[];
  similarity_threshold: number;
  max_results: number;
  filter?: {
    user_id: string;
    folder_id?: string;
    transcript_id?: string;
  };
}

export interface VectorSearchResponse {
  results: VectorSearchResult[];
  query_time: number;
  total_results: number;
}

export interface EmbeddingRequest {
  text: string;
  model: string;
}

export interface EmbeddingResponse {
  embedding: number[];
  model: string;
  usage: {
    prompt_tokens: number;
    total_tokens: number;
  };
}

export interface VectorUpsertRequest {
  chunks: Array<{
    id: string;
    content: string;
    embedding: number[];
    metadata: {
      transcript_id: string;
      user_id: string;
      start_time?: number;
      end_time?: number;
      chunk_index: number;
    };
  }>;
}

export interface VectorStats {
  total_vectors: number;
  dimensions: number;
  index_size: number;
  avg_similarity: number;
}
