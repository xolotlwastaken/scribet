'use client'

import { useState } from 'react'
import { InfluencerSearchResult } from '@/types/influencer'

export function useInfluencerSearch() {
  const [results, setResults] = useState<InfluencerSearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = async (query: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit: 12, threshold: 0.7 }),
      })

      if (!response.ok) {
        throw new Error('Search failed')
      }

      const data = await response.json()
      setResults(data.results || [])
    } catch (error) {
      console.error('Search error:', error)
      setError('Failed to search influencers. Please try again.')
      setResults([])
    } finally {
      setIsLoading(false)
    }
  }

  return { results, isLoading, error, search }
}
