-- Enable pgvector extension for vector embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column to transcript_chunks
ALTER TABLE transcript_chunks 
ADD COLUMN embedding VECTOR(768); -- Google Gemini embedding size

-- Create vector similarity search index
CREATE INDEX idx_transcript_chunks_embedding ON transcript_chunks 
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Function for vector similarity search with user/folder filtering
CREATE OR REPLACE FUNCTION search_transcript_chunks(
  query_embedding VECTOR(768),
  target_user_id UUID,
  target_folder_id UUID DEFAULT NULL,
  similarity_threshold FLOAT DEFAULT 0.5,
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  transcript_id UUID,
  content TEXT,
  start_time INT,
  end_time INT,
  chunk_index INT,
  similarity FLOAT,
  transcript_title TEXT,
  transcript_folder_id UUID
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    tc.id,
    tc.transcript_id,
    tc.content,
    tc.start_time,
    tc.end_time,
    tc.chunk_index,
    1 - (tc.embedding <=> query_embedding) AS similarity,
    t.title AS transcript_title,
    t.folder_id AS transcript_folder_id
  FROM transcript_chunks tc
  JOIN transcripts t ON tc.transcript_id = t.id
  WHERE 
    tc.user_id = target_user_id
    AND tc.embedding IS NOT NULL
    AND (target_folder_id IS NULL OR t.folder_id = target_folder_id)
    AND 1 - (tc.embedding <=> query_embedding) > similarity_threshold
  ORDER BY tc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get embedding statistics for a user/folder
CREATE OR REPLACE FUNCTION get_embedding_stats(
  target_user_id UUID,
  target_folder_id UUID DEFAULT NULL
)
RETURNS TABLE (
  total_chunks BIGINT,
  chunks_with_embeddings BIGINT,
  avg_similarity FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) AS total_chunks,
    COUNT(tc.embedding) AS chunks_with_embeddings,
    AVG(1 - (tc.embedding <=> tc.embedding)) AS avg_similarity
  FROM transcript_chunks tc
  JOIN transcripts t ON tc.transcript_id = t.id
  WHERE 
    tc.user_id = target_user_id
    AND (target_folder_id IS NULL OR t.folder_id = target_folder_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
