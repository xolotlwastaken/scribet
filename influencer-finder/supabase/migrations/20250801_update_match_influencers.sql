-- Migration: Update match_influencers function to use profile_embedding
-- Run this script in your Supabase SQL editor

CREATE OR REPLACE FUNCTION match_influencers(
    query_embedding VECTOR(768),
    match_threshold FLOAT DEFAULT 0.8,
    match_count INT DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    username VARCHAR(255),
    display_name VARCHAR(255),
    bio TEXT,
    follower_count INTEGER,
    verified BOOLEAN,
    topics TEXT[],
    similarity FLOAT
)
LANGUAGE SQL STABLE
AS $$
SELECT
    i.id,
    i.username,
    i.display_name,
    i.bio,
    i.follower_count,
    i.verified,
    i.topics,
    1 - (i.profile_embedding <=> query_embedding) AS similarity
FROM influencers i
WHERE i.profile_embedding IS NOT NULL
    AND 1 - (i.profile_embedding <=> query_embedding) > match_threshold
ORDER BY i.profile_embedding <=> query_embedding
LIMIT match_count;
$$;
