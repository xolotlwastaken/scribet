// Simple script to check transcript chunks status

const { createClient } = require('@supabase/supabase-js');

async function checkChunksStatus() {
  // You need to replace these with your actual values
  const supabaseUrl = 'https://ietinmlhtkrxgcfgdlkg.supabase.co';
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';
  
  console.log('Supabase URL:', supabaseUrl);
  console.log('Service key available:', !!supabaseKey);

  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Count total chunks
    const { count: totalChunks, error: countError } = await supabase
      .from('transcript_chunks')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      console.error('Error counting total chunks:', countError);
      return;
    }

    // Count chunks with embeddings
    const { count: chunksWithEmbeddings, error: embeddingCountError } = await supabase
      .from('transcript_chunks')
      .select('*', { count: 'exact', head: true })
      .not('embedding', 'is', null);

    if (embeddingCountError) {
      console.error('Error counting chunks with embeddings:', embeddingCountError);
      return;
    }

    // Count chunks without embeddings
    const { count: chunksWithoutEmbeddings, error: noEmbeddingCountError } = await supabase
      .from('transcript_chunks')
      .select('*', { count: 'exact', head: true })
      .is('embedding', null);

    if (noEmbeddingCountError) {
      console.error('Error counting chunks without embeddings:', noEmbeddingCountError);
      return;
    }

    console.log('=== Transcript Chunks Status ===');
    console.log(`Total chunks: ${totalChunks}`);
    console.log(`Chunks with embeddings: ${chunksWithEmbeddings}`);
    console.log(`Chunks without embeddings: ${chunksWithoutEmbeddings}`);
    
    if (chunksWithoutEmbeddings > 0) {
      // Get sample of chunks without embeddings
      const { data: sampleChunks, error: sampleError } = await supabase
        .from('transcript_chunks')
        .select('id, content, created_at')
        .is('embedding', null)
        .limit(5);

      if (!sampleError && sampleChunks) {
        console.log('\n=== Sample chunks without embeddings ===');
        sampleChunks.forEach((chunk, index) => {
          console.log(`${index + 1}. ID: ${chunk.id}`);
          console.log(`   Content: ${chunk.content.substring(0, 100)}...`);
          console.log(`   Created: ${chunk.created_at}`);
          console.log('');
        });
      }
    }

  } catch (error) {
    console.error('Error checking chunks status:', error);
  }
}

checkChunksStatus();
