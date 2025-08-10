-- Fix RLS policy for chat files storage
-- The issue is that we're storing full paths like "conversationId/filename" in file_url
-- but the original policy was only checking the filename part

-- Drop the old policy
DROP POLICY IF EXISTS "Users can view chat files from their conversations" ON storage.objects;

-- Create a new policy that properly matches the full file path
CREATE POLICY "Users can view chat files from their conversations" ON storage.objects
FOR SELECT USING (
  bucket_id = 'chat-files' AND 
  auth.role() = 'authenticated' AND
  (
    -- Brand users can view files from their conversations
    EXISTS (
      SELECT 1 FROM chat_conversations cc
      JOIN chat_messages cm ON cm.conversation_id = cc.id
      WHERE cc.brand_user_id = auth.uid()
      AND cm.file_url IS NOT NULL
      AND storage.objects.name = cm.file_url -- Match the full stored path
    )
    OR
    -- Influencers can view files from their conversations
    EXISTS (
      SELECT 1 FROM chat_conversations cc
      JOIN chat_messages cm ON cm.conversation_id = cc.id
      WHERE cc.influencer_id = auth.uid()
      AND cm.file_url IS NOT NULL
      AND storage.objects.name = cm.file_url -- Match the full stored path
    )
  )
);
