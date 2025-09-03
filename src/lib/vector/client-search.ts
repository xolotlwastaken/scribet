// Client-side vector search that uses the backend API

import type { VectorSearchResult, VectorSearchOptions } from '@/lib/vector/search';

export class ClientVectorSearchClient {
  /**
   * Search for similar content using the backend API
   */
  async searchSimilar(
    query: string,
    options: VectorSearchOptions = {}
  ): Promise<VectorSearchResult[]> {
    const {
      limit = 10,
      threshold = 0.6,
      folderId,
      transcriptIds
    } = options;

    try {
      const response = await fetch('/api/search/vector', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          folderId,
          limit,
          threshold,
          transcriptIds,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Vector search failed');
      }

      const data = await response.json();
      return data.results || [];

    } catch (error) {
      console.error('Client vector search error:', error);
      throw new Error(`Vector search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
