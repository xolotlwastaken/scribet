// Server-side RAG chat client for use in API routes

import { GoogleGenerativeAI } from '@google/generative-ai';
import { VectorSearchClient, type VectorSearchResult } from '@/lib/vector/search';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';

export interface ServerChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: ServerCitation[];
  confidence_score?: number;
  created_at: string;
}

export interface ServerCitation {
  transcript_id: string;
  transcript_title: string;
  chunk_content: string;
  start_time: number;
  end_time: number;
  similarity: number;
}

export interface ServerChatConfig {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topK?: number;
  topP?: number;
  searchThreshold?: number;
  maxCitations?: number;
}

export interface ServerChatResponse {
  content: string;
  citations: ServerCitation[];
  confidence_score: number;
  search_results_count: number;
}

export class ServerRagChatClient {
  private genAI: GoogleGenerativeAI;
  private vectorSearch: VectorSearchClient;
  private supabase = createRouteHandlerClient<Database>({ cookies });
  private config: Required<ServerChatConfig>;

  constructor(
    googleApiKey: string,
    config: ServerChatConfig = {}
  ) {
    if (!googleApiKey) {
      throw new Error('Google AI API key is required');
    }

    this.genAI = new GoogleGenerativeAI(googleApiKey);
    this.vectorSearch = new VectorSearchClient(googleApiKey, this.supabase);
    
    this.config = {
      model: config.model ?? 'gemini-1.5-pro',
      maxTokens: config.maxTokens ?? 4096,
      temperature: config.temperature ?? 0.7,
      topK: config.topK ?? 40,
      topP: config.topP ?? 0.95,
      searchThreshold: config.searchThreshold ?? 0.6,
      maxCitations: config.maxCitations ?? 5,
    };
  }

  /**
   * Send a chat message and get a response with citations
   */
  async sendMessage(
    message: string,
    conversationId: string,
    userId: string,
    folderId?: string
  ): Promise<ServerChatResponse> {
    try {
      // Step 1: Search for relevant context
      const searchResults = await this.vectorSearch.searchSimilar(message, {
        limit: 10,
        threshold: this.config.searchThreshold,
        folderId,
      });

      // Step 2: Prepare context and citations
      const context = this.prepareContext(searchResults);
      const citations = this.prepareCitations(searchResults);

      // Step 3: Generate AI response
      const model = this.genAI.getGenerativeModel({ 
        model: this.config.model,
        generationConfig: {
          temperature: this.config.temperature,
          topK: this.config.topK,
          topP: this.config.topP,
          maxOutputTokens: this.config.maxTokens,
        },
      });

      const prompt = this.buildPrompt(message, context);
      const result = await model.generateContent(prompt);
      const response = result.response;
      const responseText = response.text();

      const chatResponse: ServerChatResponse = {
        content: responseText,
        citations,
        confidence_score: citations.length > 0 ? 0.8 : 0.3,
        search_results_count: searchResults.length,
      };

      // Step 4: Save the conversation
      await this.saveMessage(conversationId, userId, 'user', message);
      await this.saveMessage(
        conversationId,
        userId,
        'assistant',
        responseText,
        citations,
        chatResponse.confidence_score
      );

      return chatResponse;

    } catch (error) {
      console.error('Server RAG chat error:', error);
      throw new Error(`Chat failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get or create a conversation for a folder
   */
  async getOrCreateConversation(title: string, folderId: string, userId: string): Promise<string> {
    // Convert 'root' to null for database operations
    const dbFolderId = folderId === 'root' ? null : folderId;
    
    // First, try to find existing conversations for this folder
    const { data: existingConversations, error: findError } = await this.supabase
      .from('chat_conversations')
      .select('id')
      .eq('user_id', userId)
      .eq('folder_id', dbFolderId)  // This will match null for root folder
      .order('updated_at', { ascending: false })
      .limit(1);

    if (findError) {
      throw new Error(`Failed to check for existing conversation: ${findError.message}`);
    }

    // If conversation exists, return the most recent one
    if (existingConversations && existingConversations.length > 0) {
      return existingConversations[0].id;
    }

    // If no conversation exists, create a new one
    const { data, error } = await this.supabase
      .from('chat_conversations')
      .insert({
        user_id: userId,
        title,
        folder_id: dbFolderId,  // This can be null for root folder
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to create conversation: ${error.message}`);
    }

    return data.id;
  }

  private prepareContext(searchResults: VectorSearchResult[]): string {
    if (searchResults.length === 0) {
      return 'No relevant context found in the transcripts.';
    }

    const contextSections = searchResults
      .slice(0, this.config.maxCitations)
      .map((result, index) => {
        return `[Source ${index + 1} - ${result.transcript_title || 'Unknown'}] ${result.content}`;
      });

    return `Based on the following transcript content:\n\n${contextSections.join('\n\n')}`;
  }

  private prepareCitations(searchResults: VectorSearchResult[]): ServerCitation[] {
    return searchResults
      .slice(0, this.config.maxCitations)
      .map(result => ({
        transcript_id: result.transcript_id,
        transcript_title: result.transcript_title || 'Unknown',
        chunk_content: result.content,
        start_time: result.start_time,
        end_time: result.end_time,
        similarity: result.similarity,
      }));
  }

  private buildPrompt(userMessage: string, context: string): string {
    return `You are an AI assistant that helps users understand and analyze audio transcripts. You have access to transcript content and should provide helpful, accurate responses based on that content.

${context}

User Question: ${userMessage}

Please provide a helpful response based on the transcript content above. If the question cannot be answered from the available transcripts, politely explain that and suggest what type of information would be needed.`;
  }

  private async saveMessage(
    conversationId: string,
    userId: string,
    role: 'user' | 'assistant',
    content: string,
    citations?: ServerCitation[],
    confidenceScore?: number
  ): Promise<void> {
    const { error } = await this.supabase
      .from('chat_messages')
      .insert({
        conversation_id: conversationId,
        user_id: userId,
        role,
        content,
        citations: citations || null,
        confidence_score: confidenceScore || null,
      });

    if (error) {
      throw new Error(`Failed to save message: ${error.message}`);
    }
  }
}
