-- Migration: Add Reddit enrichment fields to influencers table and create related tables

-- 1. Add new columns to influencers table
ALTER TABLE influencers
ADD COLUMN reddit_account_age integer,
ADD COLUMN reddit_karma integer,
ADD COLUMN reddit_bio text,
ADD COLUMN reddit_top_subreddits text[],
ADD COLUMN reddit_niche_topics text[],
ADD COLUMN reddit_engagement_upvotes integer,
ADD COLUMN reddit_engagement_comments integer,
ADD COLUMN reddit_engagement_awards integer;

-- 2. Create table for top posts
CREATE TABLE IF NOT EXISTS influencer_reddit_posts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    influencer_id uuid REFERENCES influencers(id) ON DELETE CASCADE,
    subreddit text NOT NULL,
    title text NOT NULL,
    url text NOT NULL,
    upvotes integer,
    comments integer,
    awards integer,
    created_at timestamp with time zone DEFAULT now()
);

-- 3. Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_influencer_reddit_posts_influencer_id ON influencer_reddit_posts(influencer_id);
