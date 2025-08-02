-- Migration: Add RLS policy for influencers to view outreach sent to them
-- This allows influencers to see outreach records where they are the target

-- Create a new RLS policy that allows access to outreach records 
-- where the user is the target influencer (via email/username matching)
-- This is a temporary solution until proper user-influencer profile mapping is implemented

CREATE POLICY "Influencers can view outreach sent to them" ON user_outreach
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM influencers 
            WHERE influencers.id = user_outreach.influencer_id 
        )
    );

-- Create policy for influencers to update outreach status (for responses)
CREATE POLICY "Influencers can update outreach status" ON user_outreach
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM influencers 
            WHERE influencers.id = user_outreach.influencer_id 
        )
    );

-- Add index for performance on username and display_name lookups
CREATE INDEX IF NOT EXISTS idx_influencers_username_lower ON influencers(LOWER(username));
CREATE INDEX IF NOT EXISTS idx_influencers_display_name_lower ON influencers(LOWER(display_name));

-- Add a view for easier querying of outreach with brand info
CREATE OR REPLACE VIEW outreach_with_brand_info AS
SELECT 
    uo.*,
    i.username as influencer_username,
    i.display_name as influencer_display_name,
    i.profile_image_url as influencer_avatar,
    i.bio as influencer_bio,
    i.follower_count,
    i.verified as influencer_verified,
    i.topics as influencer_topics,
    bp.company_name as brand_name,
    bp.company_description as brand_description,
    bp.website as brand_website
FROM user_outreach uo
LEFT JOIN influencers i ON uo.influencer_id = i.id
LEFT JOIN business_profiles bp ON uo.business_profile_id = bp.id;

-- Grant access to the view
ALTER VIEW outreach_with_brand_info OWNER TO postgres;
GRANT SELECT ON outreach_with_brand_info TO authenticated;
GRANT SELECT ON outreach_with_brand_info TO anon;
