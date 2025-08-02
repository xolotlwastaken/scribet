-- Add business_profile_id to user_outreach table
-- This allows users to organize outreach by different business profiles

-- Add the business_profile_id column
ALTER TABLE user_outreach 
ADD COLUMN business_profile_id UUID REFERENCES business_profiles(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_user_outreach_business_profile_id ON user_outreach(business_profile_id);

-- Update the RLS policy to consider business profile access (optional - for now keep simple)
-- Users can access their own outreach data regardless of business profile
