import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';
import { VectorSearchClient } from '@/lib/vector/search';

export async function POST(request: NextRequest) {
  try {
    const { query, folderId, limit, threshold } = await request.json();
    
    // Initialize Supabase client
    const supabase = createRouteHandlerClient<Database>({ cookies });

    // Verify user authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get Google AI API key from environment
    const googleApiKey = process.env.GOOGLE_AI_API_KEY;
    if (!googleApiKey) {
      return NextResponse.json(
        { error: 'Google AI API key not configured' },
        { status: 500 }
      );
    }

    // Initialize vector search client
    const vectorSearch = new VectorSearchClient(googleApiKey);

    // Perform the search
    const searchResults = await vectorSearch.searchSimilar(query, {
      limit: limit || 10,
      threshold: threshold || 0.6,
      folderId: folderId || undefined,
    });

    return NextResponse.json({
      success: true,
      results: searchResults,
      count: searchResults.length,
    });

  } catch (error) {
    console.error('Vector search API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
