-- Fix RLS policies for chat system
-- This updates the RLS policies to be more straightforward

-- Drop existing policies
DROP POLICY IF EXISTS "Users can access their conversations as influencer" ON chat_conversations;
DROP POLICY IF EXISTS "Users can access messages in their conversations" ON chat_messages;

-- Recreate with simplified logic
CREATE POLICY "Users can access their conversations as influencer" 
    ON chat_conversations 
    FOR ALL 
    USING (
        -- Direct match if the user's auth.uid() matches the influencer record id
        EXISTS (
            SELECT 1 FROM influencers 
            WHERE id = chat_conversations.influencer_id 
            AND id = auth.uid()
        )
    );

-- RLS Policies for chat_messages  
CREATE POLICY "Users can access messages in their conversations" 
    ON chat_messages 
    FOR ALL 
    USING (
        conversation_id IN (
            SELECT id FROM chat_conversations 
            WHERE auth.uid() = brand_user_id 
            OR EXISTS (
                SELECT 1 FROM influencers 
                WHERE id = chat_conversations.influencer_id 
                AND id = auth.uid()
            )
        )
    );
