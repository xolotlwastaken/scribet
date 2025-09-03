// Client-side RAG chat client that uses backend APIs

import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/database';
import type { ChatMessage } from '@/lib/chat/rag-client';

export interface ChatResponse {
  content: string;
  citations: Array<{
    transcript_id: string;
    transcript_title: string;
    chunk_content: string;
    start_time: number;
    end_time: number;
    similarity: number;
  }>;
  confidence_score: number;
  search_results_count: number;
}

export class ClientRagChatClient {
  private supabase = createClientComponentClient<Database>();

  /**
   * Send a chat message using the backend API
   */
  async sendMessage(
    message: string,
    conversationId: string,
    folderId?: string
  ): Promise<ChatResponse> {
    try {
      const response = await fetch('/api/chat/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          conversationId,
          folderId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Chat request failed');
      }

      const data = await response.json();
      return data.response;

    } catch (error) {
      console.error('Client chat error:', error);
      throw new Error(`Chat failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get conversation history
   */
  async getConversationHistory(conversationId: string): Promise<ChatMessage[]> {
    try {
      const { data, error } = await this.supabase
        .from('chat_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) {
        throw new Error(`Failed to get conversation history: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      throw new Error(`Failed to get conversation history: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get or create a conversation for a folder
   */
  async getOrCreateConversation(title: string, folderId: string): Promise<string> {
    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          folderId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create conversation');
      }

      const data = await response.json();
      return data.conversationId;

    } catch (error) {
      console.error('Client conversation creation error:', error);
      throw new Error(`Failed to create conversation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}
