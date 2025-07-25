-- Migration: Add CRM tables for user outreach tracking
-- Run this script in your Supabase SQL editor after the main database setup

-- Create user outreach tracking table
CREATE TABLE IF NOT EXISTS user_outreach (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    influencer_id UUID NOT NULL REFERENCES influencers(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'replied', 'ignored', 'interested')),
    message_content TEXT,
    notes TEXT,
    contacted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, influencer_id)
);

-- Enable Row Level Security
ALTER TABLE user_outreach ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can only access their own outreach data" ON user_outreach
    FOR ALL USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_outreach_user_id ON user_outreach(user_id);
CREATE INDEX IF NOT EXISTS idx_user_outreach_status ON user_outreach(status);
CREATE INDEX IF NOT EXISTS idx_user_outreach_updated ON user_outreach(updated_at DESC);

-- Create function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_user_outreach_updated_at 
    BEFORE UPDATE ON user_outreach 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
