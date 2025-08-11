import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateEmbedding, generateMatchReason } from '@/lib/gemini/client'
import { z } from 'zod'
import { Influencer } from '@/types/influencer'


const searchSchema = z.object({
  query: z.string().optional(),
  business_profile_id: z.string().optional(),
  limit: z.number().min(1).max(50).default(10),
  threshold: z.number().min(0).max(1).default(0.7),
})


export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, business_profile_id, limit, threshold } = searchSchema.parse(body);

    console.log('🔍 Search request:', { query, business_profile_id, limit, threshold });

    const supabase = await createClient();
    let embedding: number[] | null = null;
    let embeddingSource = '';

    if (business_profile_id) {
      // Fetch embedding from business_profiles
      const { data: profile, error: profileError } = await supabase
        .from('business_profiles')
        .select('embedding')
        .eq('id', business_profile_id)
        .single();
      if (profileError || !profile?.embedding) {
        return NextResponse.json({ error: 'Business profile embedding not found' }, { status: 400 });
      }
      embedding = profile.embedding;
      embeddingSource = 'business_profile';
    } else if (query) {
      embedding = await generateEmbedding(query);
      embeddingSource = 'query';
    } else {
      return NextResponse.json({ error: 'Must provide either query or business_profile_id' }, { status: 400 });
    }

    console.log('📊 Using embedding from:', embeddingSource);

    // Check if we have any influencers with embeddings
    const { data: allInfluencers, error: countError } = await supabase
      .from('influencers')
      .select('id, username, bio, profile_embedding')
      .limit(5);

    // ...existing debug logs and stats...

    // Perform vector search
    const { data: matches, error } = await supabase.rpc('match_influencers', {
      query_embedding: embedding,
      match_count: limit,
      match_threshold: threshold,
    });

    if (error) {
      console.error('❌ Search error:', error);
      return NextResponse.json({ error: 'Search failed', details: error.message }, { status: 500 });
    }

    // Generate match reasons for top results
    const matchReasonInput = query ?? '[Business Profile Based Search]';
    const resultsWithReasons = await Promise.all(
      (matches || []).map(async (influencer: Influencer) => {
        try {
          const matchReason = await generateMatchReason(
            matchReasonInput,
            influencer.bio || '',
            influencer.topics || []
          );
          return { ...influencer, matchReason };
        } catch (error) {
          console.error('Failed to generate match reason:', error);
          return { ...influencer, matchReason: 'Good match based on content similarity.' };
        }
      })
    );

    return NextResponse.json({ results: resultsWithReasons });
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
      .select('id, username, bio, profile_embedding, topics')
      .not('profile_embedding', 'is', null)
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
        embeddingDimensions: influencers[0].profile_embedding?.length,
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
