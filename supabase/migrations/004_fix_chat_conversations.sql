-- Fix chat_conversations table to allow null folder_id
-- This allows conversations to exist independently and search across folders dynamically

-- Drop the NOT NULL constraint on folder_id
ALTER TABLE chat_conversations ALTER COLUMN folder_id DROP NOT NULL;

-- Update the foreign key constraint to SET NULL instead of CASCADE
-- when a folder is deleted (so conversations don't get deleted)
ALTER TABLE chat_conversations 
DROP CONSTRAINT chat_conversations_folder_id_fkey;

ALTER TABLE chat_conversations 
ADD CONSTRAINT chat_conversations_folder_id_fkey 
FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE SET NULL;

-- Add a new column to track which folder context the chat is happening in
-- This is different from folder_id - it's the current folder being searched
ALTER TABLE chat_conversations 
ADD COLUMN current_folder_id UUID REFERENCES folders(id) ON DELETE SET NULL;
