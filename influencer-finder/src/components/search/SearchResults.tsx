'use client'

import { InfluencerSearchResult } from '@/types/influencer'
import { InfluencerCard } from './InfluencerCard'

interface SearchResultsProps {
  results: InfluencerSearchResult[]
  isLoading: boolean
  onViewDetails: (id: string) => void
  onStartOutreach: (id: string) => void
  businessProfileId?: string
}

export function SearchResults({
  results,
  isLoading,
  onViewDetails,
  onStartOutreach,
  businessProfileId,
}: SearchResultsProps) {
  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-80 bg-gray-200 animate-pulse rounded-lg"
          />
        ))}
      </div>
    )
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">
          No influencers found. Try adjusting your search query.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">
          Found {results.length} matching influencers
        </h2>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {results.map((influencer) => (
          <InfluencerCard
            key={influencer.id}
            influencer={influencer}
            onViewDetails={onViewDetails}
            onStartOutreach={onStartOutreach}
            businessProfileId={businessProfileId}
          />
        ))}
      </div>
    </div>
  )
}
