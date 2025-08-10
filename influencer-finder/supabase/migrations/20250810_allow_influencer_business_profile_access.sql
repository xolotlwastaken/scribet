-- Migration: Allow influencers to view business profiles for their conversations
-- This enables the chat interface to show business profile data (company name, industry) 
-- to influencers when they view their conversations

-- Add policy to allow influencers to view business profiles for conversations they participate in
CREATE POLICY "Influencers can view business profiles for their conversations" 
ON public.business_profiles
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 
    FROM public.chat_conversations cc 
    WHERE cc.product_profile_id = business_profiles.id 
    AND cc.influencer_id = auth.uid()
  )
);
