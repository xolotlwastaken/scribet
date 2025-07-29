-- Migration: Remove redundant Reddit fields from influencers table

ALTER TABLE influencers
DROP COLUMN IF EXISTS reddit_bio,
DROP COLUMN IF EXISTS reddit_niche_topics;

-- The following columns are kept as unique Reddit enrichment metrics:
-- reddit_account_age, reddit_karma, reddit_top_subreddits, reddit_engagement_upvotes, reddit_engagement_comments, reddit_engagement_awards
