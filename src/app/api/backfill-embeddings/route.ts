// API route to backfill embeddings for existing transcript chunks

import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';
import { EmbeddingGenerator } from '@/lib/transcription/embeddings';

export async function POST(request: NextRequest) {
  try {
    // Initialize Supabase client
    const supabase = createRouteHandlerClient<Database>({ cookies });

    // Verify user authentication
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get Google AI API key for embeddings
    const googleApiKey = process.env.GOOGLE_CLOUD_API_KEY;
    if (!googleApiKey) {
      return NextResponse.json(
        { error: 'Google AI API key not configured' },
        { status: 500 }
      );
    }

    // Initialize embedding generator
    const embeddingGenerator = new EmbeddingGenerator(googleApiKey);

    // Find chunks without embeddings for this user
    const { data: chunksWithoutEmbeddings, error: fetchError } = await supabase
      .from('transcript_chunks')
      .select('id, content')
      .eq('user_id', session.user.id)
      .is('embedding', null);

    if (fetchError) {
      console.error('Failed to fetch chunks:', fetchError);
      return NextResponse.json(
        { error: 'Failed to fetch chunks' },
        { status: 500 }
      );
    }

    if (!chunksWithoutEmbeddings || chunksWithoutEmbeddings.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No chunks found without embeddings',
        processedCount: 0,
      });
    }

    console.log(`Found ${chunksWithoutEmbeddings.length} chunks without embeddings`);

    // Generate embeddings in batches
    const batchSize = 10;
    let processedCount = 0;
    let errorCount = 0;

    for (let i = 0; i < chunksWithoutEmbeddings.length; i += batchSize) {
      const batch = chunksWithoutEmbeddings.slice(i, i + batchSize);
      const chunkTexts = batch.map(chunk => chunk.content);
      
      try {
        console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunksWithoutEmbeddings.length / batchSize)}`);
        
        const embeddingResult = await embeddingGenerator.generateBatchEmbeddings(chunkTexts);
        
        // Update each chunk with its embedding
        for (let j = 0; j < batch.length; j++) {
          const chunk = batch[j];
          const embedding = embeddingResult.embeddings[j];
          
          if (embedding) {
            const { error: updateError } = await supabase
              .from('transcript_chunks')
              .update({ embedding: embedding.embedding })
              .eq('id', chunk.id)
              .eq('user_id', session.user.id);
            
            if (updateError) {
              console.error(`Failed to update chunk ${chunk.id}:`, updateError);
              errorCount++;
            } else {
              processedCount++;
            }
          } else {
            console.warn(`No embedding generated for chunk ${chunk.id}`);
            errorCount++;
          }
        }
        
        // Add a small delay between batches to respect rate limits
        if (i + batchSize < chunksWithoutEmbeddings.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
      } catch (error) {
        console.error(`Failed to process batch starting at index ${i}:`, error);
        errorCount += batch.length;
      }
    }

    console.log(`Backfill completed: ${processedCount} successful, ${errorCount} errors`);

    return NextResponse.json({
      success: true,
      message: `Embeddings backfilled for ${processedCount} chunks`,
      processedCount,
      errorCount,
      totalFound: chunksWithoutEmbeddings.length,
    });

  } catch (error) {
    console.error('Backfill embeddings error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
