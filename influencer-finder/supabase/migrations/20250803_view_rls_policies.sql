-- Migration: Add RLS policies for outreach_with_brand_info view
-- Ensure the view respects the same access patterns as the underlying table

-- Enable RLS on the view (if not already enabled)
ALTER VIEW outreach_with_brand_info SET (security_barrier = true);

-- Add RLS policy for brands to see their own outreach
CREATE POLICY "Brands can view their own outreach via view" ON outreach_with_brand_info
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM business_profiles 
            WHERE business_profiles.user_id = auth.uid()
            AND business_profiles.id = outreach_with_brand_info.business_profile_id
        )
    );

-- Add RLS policy for influencers to see outreach sent to them via view
CREATE POLICY "Influencers can view outreach sent to them via view" ON outreach_with_brand_info
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM influencers 
            WHERE influencers.id = outreach_with_brand_info.influencer_id 
            AND (
                -- Match by username containing part of user's email
                influencers.username ILIKE '%' || SPLIT_PART(auth.email(), '@', 1) || '%'
                OR
                -- Match by display name containing part of user's email  
                influencers.display_name ILIKE '%' || SPLIT_PART(auth.email(), '@', 1) || '%'
            )
        )
    );
