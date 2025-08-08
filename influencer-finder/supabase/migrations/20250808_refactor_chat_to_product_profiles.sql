-- Migration: Refactor chat system to be scoped to product profiles instead of outreach
-- This allows each product profile to have its own chat threads with influencers

-- Step 1: Add product_profile_id column to chat_conversations
ALTER TABLE chat_conversations 
ADD COLUMN product_profile_id UUID REFERENCES business_profiles(id) ON DELETE CASCADE;

-- Step 2: Migrate existing data (if any) - assign to first business profile of the user
-- This is a temporary migration step - you may want to handle this differently
UPDATE chat_conversations 
SET product_profile_id = (
  SELECT bp.id 
  FROM business_profiles bp 
  WHERE bp.user_id = chat_conversations.brand_user_id 
  LIMIT 1
)
WHERE product_profile_id IS NULL;

-- Step 3: Make product_profile_id NOT NULL after migration
ALTER TABLE chat_conversations 
ALTER COLUMN product_profile_id SET NOT NULL;

-- Step 4: Drop the old outreach_id column and its constraint
ALTER TABLE chat_conversations 
DROP CONSTRAINT IF EXISTS chat_conversations_outreach_id_key;

ALTER TABLE chat_conversations 
DROP COLUMN IF EXISTS outreach_id;

-- Step 5: Create new unique constraint on product_profile_id + influencer_id
-- This ensures one conversation per product profile + influencer pair
ALTER TABLE chat_conversations 
ADD CONSTRAINT chat_conversations_product_influencer_unique 
UNIQUE (product_profile_id, influencer_id);

-- Step 6: Update indexes
DROP INDEX IF EXISTS idx_chat_conversations_outreach;
CREATE INDEX IF NOT EXISTS idx_chat_conversations_product_profile ON chat_conversations(product_profile_id);

-- Step 7: Update RLS policies for the new schema
DROP POLICY IF EXISTS "Users can access their conversations as brand" ON chat_conversations;
DROP POLICY IF EXISTS "Users can access their conversations as influencer" ON chat_conversations;

-- Brand users can access conversations for their product profiles
CREATE POLICY "Brand users can access their product conversations" 
    ON chat_conversations 
    FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM business_profiles 
            WHERE id = chat_conversations.product_profile_id 
            AND user_id = auth.uid()
        )
    );

-- Influencers can access conversations they are part of
CREATE POLICY "Influencers can access their conversations" 
    ON chat_conversations 
    FOR ALL 
    USING (
        EXISTS (
            SELECT 1 FROM influencers 
            WHERE id = chat_conversations.influencer_id 
            AND user_id = auth.uid()
        )
    );

-- Step 8: Update chat_messages RLS policy
DROP POLICY IF EXISTS "Users can access messages in their conversations" ON chat_messages;

CREATE POLICY "Users can access messages in their conversations" 
    ON chat_messages 
    FOR ALL 
    USING (
        conversation_id IN (
            SELECT id FROM chat_conversations 
            WHERE EXISTS (
                SELECT 1 FROM business_profiles 
                WHERE id = chat_conversations.product_profile_id 
                AND user_id = auth.uid()
            )
            OR EXISTS (
                SELECT 1 FROM influencers 
                WHERE id = chat_conversations.influencer_id 
                AND user_id = auth.uid()
            )
        )
    );

-- Step 9: Add helpful comments
COMMENT ON COLUMN chat_conversations.product_profile_id IS 'References the specific business/product profile that this conversation belongs to';
COMMENT ON CONSTRAINT chat_conversations_product_influencer_unique ON chat_conversations IS 'Ensures one conversation per product profile and influencer pair';
