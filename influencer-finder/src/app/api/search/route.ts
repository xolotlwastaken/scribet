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
    
    console.log('🔍 Search request:', { query, limit, threshold })

    // Generate embedding for search query
    const embedding = await generateEmbedding(query)
    console.log('📊 Generated embedding dimensions:', embedding.length)
    console.log('📊 Embedding sample (first 5 values):', embedding.slice(0, 5))

    // Check if we have any influencers with embeddings
    const supabase = await createClient()
    
    // First, check if there are any influencers at all
    const { data: allInfluencers, error: countError } = await supabase
      .from('influencers')
      .select('id, username, bio, bio_embedding')
      .limit(5)
    
    console.log('👥 Sample influencers in database:', allInfluencers?.map(inf => ({
      id: inf.id,
      username: inf.username,
      hasBio: !!inf.bio,
      bioLength: inf.bio?.length || 0,
      hasEmbedding: !!inf.bio_embedding,
      embeddingLength: inf.bio_embedding?.length || 0
    })))

    // Check total count
    const { count: totalCount } = await supabase
      .from('influencers')
      .select('*', { count: 'exact', head: true })
    
    const { count: embeddingCount } = await supabase
      .from('influencers')
      .select('*', { count: 'exact', head: true })
      .not('bio_embedding', 'is', null)
    
    console.log('📈 Database stats:', {
      totalInfluencers: totalCount,
      influencersWithEmbeddings: embeddingCount
    })

    // Perform vector search
    const { data: matches, error } = await supabase.rpc('match_influencers', {
      query_embedding: embedding,
      match_count: limit,
      match_threshold: threshold,
    })

    console.log('🎯 Vector search results:', {
      matchCount: matches?.length || 0,
      error: error?.message,
      threshold,
      limit,
      firstMatch: matches?.[0] ? {
        id: matches[0].id,
        username: matches[0].username,
        similarity: matches[0].similarity
      } : null
    })

    if (error) {
      console.error('❌ Search error:', error)
      return NextResponse.json({ error: 'Search failed', details: error.message }, { status: 500 })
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

// Temporary debugging endpoint - remove after fixing
export async function GET() {
  try {
    const supabase = await createClient()
    
    // Check database connection and data
    const { data: influencers, error } = await supabase
      .from('influencers')
      .select('id, username, bio, bio_embedding, topics')
      .not('bio_embedding', 'is', null)
      .limit(10)
    
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    
    // Check if match_influencers function exists
    const { data: functions, error: fnError } = await supabase
      .rpc('match_influencers', {
        query_embedding: new Array(768).fill(0.1), // Test with dummy embedding
        match_count: 1,
        match_threshold: 0.1
      })
    
    return NextResponse.json({
      databaseStatus: 'connected',
      influencersWithEmbeddings: influencers?.length || 0,
      sampleInfluencer: influencers?.[0] ? {
        id: influencers[0].id,
        username: influencers[0].username,
        hasBio: !!influencers[0].bio,
        embeddingDimensions: influencers[0].bio_embedding?.length,
        hasTopics: !!influencers[0].topics
      } : null,
      functionTest: {
        error: fnError?.message,
        resultsCount: functions?.length || 0
      }
    })
  } catch (error) {
    return NextResponse.json({ 
      error: 'Debug endpoint failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}
