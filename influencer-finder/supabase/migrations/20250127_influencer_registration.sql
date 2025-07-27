-- Migration: Add influencer registration system
-- Run this script in your Supabase SQL editor

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create verified influencer profiles table
CREATE TABLE IF NOT EXISTS verified_influencer_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(255) UNIQUE NOT NULL,
    display_name VARCHAR(255),
    bio TEXT,
    bio_embedding VECTOR(768),
    niche TEXT[] DEFAULT '{}',
    interests TEXT[] DEFAULT '{}',
    availability_status VARCHAR(20) DEFAULT 'available' 
        CHECK (availability_status IN ('available', 'busy', 'unavailable')),
    min_collaboration_rate INTEGER,
    preferred_collaboration_types TEXT[] DEFAULT '{}',
    location VARCHAR(255),
    profile_image_url TEXT,
    verified_accounts JSONB DEFAULT '[]',
    is_verified BOOLEAN DEFAULT FALSE,
    source VARCHAR(20) DEFAULT 'verified' 
        CHECK (source IN ('scraped', 'verified', 'merged')),
    scraped_data_id UUID REFERENCES influencers(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create collaboration requests table
CREATE TABLE IF NOT EXISTS collaboration_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    to_influencer_id UUID NOT NULL REFERENCES verified_influencer_profiles(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    collaboration_type VARCHAR(100),
    proposed_rate INTEGER,
    status VARCHAR(20) DEFAULT 'pending' 
        CHECK (status IN ('pending', 'accepted', 'declined', 'negotiating')),
    response_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update updated_at
CREATE TRIGGER update_verified_influencer_profiles_updated_at 
    BEFORE UPDATE ON verified_influencer_profiles 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_collaboration_requests_updated_at 
    BEFORE UPDATE ON collaboration_requests 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create unified influencer view (scraped + verified)
CREATE OR REPLACE VIEW unified_influencers AS
SELECT 
    id,
    username,
    display_name,
    bio,
    bio_embedding,
    follower_count,
    following_count,
    tweet_count,
    verified,
    location,
    profile_image_url,
    topics,
    'scraped' as source,
    NULL as user_id,
    NULL as availability_status,
    created_at,
    updated_at
FROM influencers
UNION ALL
SELECT 
    id,
    username,
    display_name,
    bio,
    bio_embedding,
    NULL as follower_count,
    NULL as following_count,
    NULL as tweet_count,
    is_verified as verified,
    location,
    profile_image_url,
    niche as topics,
    source,
    user_id,
    availability_status,
    created_at,
    updated_at
FROM verified_influencer_profiles;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_verified_profiles_user_id ON verified_influencer_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_verified_profiles_username ON verified_influencer_profiles(username);
CREATE INDEX IF NOT EXISTS idx_verified_profiles_availability ON verified_influencer_profiles(availability_status);
CREATE INDEX IF NOT EXISTS idx_collaboration_requests_to_user ON collaboration_requests(to_influencer_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_requests_from_user ON collaboration_requests(from_user_id);
CREATE INDEX IF NOT EXISTS idx_collaboration_requests_status ON collaboration_requests(status);

-- Vector similarity search index for verified profiles
CREATE INDEX IF NOT EXISTS idx_verified_profiles_bio_embedding 
ON verified_influencer_profiles USING ivfflat (bio_embedding vector_cosine_ops);

-- Enable Row Level Security
ALTER TABLE verified_influencer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for verified_influencer_profiles

-- Users can manage their own influencer profile
CREATE POLICY "Users can manage own influencer profile" 
    ON verified_influencer_profiles
    FOR ALL USING (auth.uid() = user_id);

-- Public read access to verified profiles (for search)
CREATE POLICY "Public read access to verified profiles" 
    ON verified_influencer_profiles
    FOR SELECT USING (true);

-- RLS Policies for collaboration_requests

-- Users can send collaboration requests
CREATE POLICY "Users can send collaboration requests" 
    ON collaboration_requests
    FOR INSERT WITH CHECK (auth.uid() = from_user_id);

-- Users can view their sent requests
CREATE POLICY "Users can view their sent requests" 
    ON collaboration_requests
    FOR SELECT USING (auth.uid() = from_user_id);

-- Influencers can view incoming requests
CREATE POLICY "Influencers can view incoming requests" 
    ON collaboration_requests
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM verified_influencer_profiles 
            WHERE id = to_influencer_id AND user_id = auth.uid()
        )
    );

-- Influencers can update request status
CREATE POLICY "Influencers can update request status" 
    ON collaboration_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM verified_influencer_profiles 
            WHERE id = to_influencer_id AND user_id = auth.uid()
        )
    );

-- Enhanced vector similarity search function for unified influencers
CREATE OR REPLACE FUNCTION match_unified_influencers(
    query_embedding VECTOR(768),
    match_threshold FLOAT DEFAULT 0.8,
    match_count INT DEFAULT 10,
    availability_filter TEXT DEFAULT NULL
)
RETURNS TABLE (
    id UUID,
    username VARCHAR(255),
    display_name VARCHAR(255),
    bio TEXT,
    follower_count INTEGER,
    verified BOOLEAN,
    topics TEXT[],
    source TEXT,
    availability_status VARCHAR(20),
    similarity FLOAT
)
LANGUAGE SQL STABLE
AS $$
SELECT
    ui.id,
    ui.username,
    ui.display_name,
    ui.bio,
    ui.follower_count,
    ui.verified,
    ui.topics,
    ui.source,
    ui.availability_status,
    1 - (ui.bio_embedding <=> query_embedding) AS similarity
FROM unified_influencers ui
WHERE ui.bio_embedding IS NOT NULL
    AND 1 - (ui.bio_embedding <=> query_embedding) > match_threshold
    AND (availability_filter IS NULL OR ui.availability_status = availability_filter OR ui.availability_status IS NULL)
ORDER BY ui.bio_embedding <=> query_embedding
LIMIT match_count;
$$;

COMMIT;
