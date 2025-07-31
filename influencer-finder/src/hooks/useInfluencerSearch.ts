'use client'

import { useState } from 'react'

import { InfluencerSearchResult } from '@/types/influencer'
import { SEARCH_LIMIT, SEARCH_THRESHOLD } from '../config/searchConfig';


export interface InfluencerSearchOptions {
  query?: string;
  business_profile_id?: string;
}

export function useInfluencerSearch() {
  const [results, setResults] = useState<InfluencerSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async (options: InfluencerSearchOptions) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...options, limit: SEARCH_LIMIT, threshold: SEARCH_THRESHOLD }),
      });

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      setResults(data.results || []);
    } catch (error) {
      console.error('Search error:', error);
      setError('Failed to search influencers. Please try again.');
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  return { results, isLoading, error, search };
}
