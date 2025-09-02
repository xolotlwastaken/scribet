// Database types matching the SQL schema

import { Citation } from './chat';

export interface Database {
  public: {
    Tables: {
      folders: {
        Row: Folder;
        Insert: Omit<Folder, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Folder, 'id' | 'user_id' | 'created_at'>>;
      };
      transcripts: {
        Row: Transcript;
        Insert: Omit<Transcript, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Transcript, 'id' | 'user_id' | 'created_at'>>;
      };
      transcript_chunks: {
        Row: TranscriptChunk;
        Insert: Omit<TranscriptChunk, 'id' | 'created_at'>;
        Update: Partial<Omit<TranscriptChunk, 'id' | 'transcript_id' | 'user_id'>>;
      };
      chat_conversations: {
        Row: ChatConversation;
        Insert: Omit<ChatConversation, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<ChatConversation, 'id' | 'user_id' | 'created_at'>>;
      };
      chat_messages: {
        Row: ChatMessage;
        Insert: Omit<ChatMessage, 'id' | 'created_at'>;
        Update: Partial<Omit<ChatMessage, 'id' | 'conversation_id' | 'user_id'>>;
      };
    };
    Functions: {
      search_transcript_chunks: {
        Args: {
          query_embedding: number[];
          target_user_id: string;
          target_folder_id?: string;
          similarity_threshold?: number;
          match_count?: number;
        };
        Returns: Array<{
          id: string;
          transcript_id: string;
          content: string;
          start_time: number;
          end_time: number;
          chunk_index: number;
          similarity: number;
          transcript_title: string;
          transcript_folder_id: string | null;
        }>;
      };
      get_embedding_stats: {
        Args: {
          target_user_id: string;
          target_folder_id?: string;
        };
        Returns: Array<{
          total_chunks: number;
          chunks_with_embeddings: number;
          avg_similarity: number;
        }>;
      };
    };
  };
}

// Core data types
export interface Folder {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Transcript {
  id: string;
  user_id: string;
  folder_id: string | null;
  title: string;
  content: string;
  duration: number | null;
  created_at: string;
  updated_at: string;
}

export interface TranscriptChunk {
  id: string;
  transcript_id: string;
  user_id: string;
  content: string;
  embedding: number[] | null;
  start_time: number | null;
  end_time: number | null;
  chunk_index: number;
  created_at: string;
}

export interface ChatConversation {
  id: string;
  user_id: string;
  folder_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  citations: Citation[];
  confidence_score: number | null;
  created_at: string;
}

// Extended types with relations
export interface FolderWithTranscripts extends Folder {
  transcripts: Transcript[];
}

export interface TranscriptWithChunks extends Transcript {
  chunks: TranscriptChunk[];
}

export interface ChatConversationWithMessages extends ChatConversation {
  messages: ChatMessage[];
}
