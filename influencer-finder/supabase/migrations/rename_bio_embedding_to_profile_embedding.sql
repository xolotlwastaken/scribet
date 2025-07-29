-- Migration: Rename bio_embedding to profile_embedding for richer influencer embeddings

ALTER TABLE influencers
RENAME COLUMN bio_embedding TO profile_embedding;
