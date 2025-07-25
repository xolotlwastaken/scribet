import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateEmbedding, generateMatchReason } from '@/lib/gemini/client'
import { z } from 'zod'

const searchSchema = z.object({
  query: z.string().min(1),
  limit: z.number().min(1).max(50).default(10),
  threshold: z.number().min(0).max(1).default(0.7),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { query, limit, threshold } = searchSchema.parse(body)

    // Generate embedding for search query
    const embedding = await generateEmbedding(query)

    // Perform vector search
    const supabase = await createClient()
    const { data: matches, error } = await supabase.rpc('match_influencers', {
      query_embedding: embedding,
      match_count: limit,
      match_threshold: threshold,
    })

    if (error) {
      console.error('Search error:', error)
      return NextResponse.json({ error: 'Search failed' }, { status: 500 })
    }

    // Generate match reasons for top results
    const resultsWithReasons = await Promise.all(
      (matches || []).map(async (influencer: any) => {
        try {
          const matchReason = await generateMatchReason(
            query,
            influencer.bio || '',
            influencer.topics || []
          )
          return { ...influencer, matchReason }
        } catch (error) {
          console.error('Failed to generate match reason:', error)
          return { ...influencer, matchReason: 'Good match based on content similarity.' }
        }
      })
    )

    return NextResponse.json({ results: resultsWithReasons })
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
