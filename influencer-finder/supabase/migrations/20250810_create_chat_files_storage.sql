-- Migration: Create storage bucket for chat files
-- This creates a Supabase storage bucket to store chat attachments

-- Create the chat-files bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-files',
  'chat-files',
  false, -- Private bucket, files will be accessed via signed URLs
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
);

-- Create RLS policies for the chat-files bucket
-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload chat files" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'chat-files' AND 
  auth.role() = 'authenticated'
);

-- Allow users to view files from conversations they're part of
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
      AND storage.objects.name = split_part(cm.file_url, '/', -1)
    )
    OR
    -- Influencers can view files from their conversations
    EXISTS (
      SELECT 1 FROM chat_conversations cc
      JOIN chat_messages cm ON cm.conversation_id = cc.id
      WHERE cc.influencer_id = auth.uid()
      AND cm.file_url IS NOT NULL
      AND storage.objects.name = split_part(cm.file_url, '/', -1)
    )
  )
);

-- Allow users to delete their own uploaded files
CREATE POLICY "Users can delete their own chat files" ON storage.objects
FOR DELETE USING (
  bucket_id = 'chat-files' AND 
  auth.role() = 'authenticated' AND
  owner = auth.uid()
);
