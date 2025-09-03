// RAG chat client for intelligent conversation with transcripts

import { GoogleGenerativeAI } from '@google/generative-ai';
import { VectorSearchClient, type VectorSearchResult } from '@/lib/vector/search';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/database';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  confidence_score?: number;
  created_at: string;
}

export interface Citation {
  transcript_id: string;
  transcript_title: string;
  chunk_content: string;
  start_time: number;
  end_time: number;
  similarity: number;
}

export interface ChatConfig {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  topK?: number;
  topP?: number;
  searchThreshold?: number;
  maxCitations?: number;
}

export interface ChatResponse {
  content: string;
  citations: Citation[];
  confidence_score: number;
  search_results_count: number;
}

export interface StreamingChatResponse {
  onChunk: (chunk: string) => void;
  onCitation: (citation: Citation) => void;
  onComplete: (response: ChatResponse) => void;
  onError: (error: Error) => void;
}

export class RagChatClient {
  private genAI: GoogleGenerativeAI;
  private vectorSearch: VectorSearchClient;
  private supabase = createClientComponentClient<Database>();
  private config: Required<ChatConfig>;

  constructor(
    googleApiKey: string,
    config: ChatConfig = {}
  ) {
    if (!googleApiKey) {
      throw new Error('Google AI API key is required');
    }

    this.genAI = new GoogleGenerativeAI(googleApiKey);
    this.vectorSearch = new VectorSearchClient(googleApiKey);
    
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
    folderId?: string
  ): Promise<ChatResponse> {
    try {
      // Step 1: Search for relevant context using vector similarity
      const searchResults = await this.vectorSearch.searchSimilar(message, {
        limit: 10,
        threshold: this.config.searchThreshold,
        folderId,
      });

      // Step 2: Prepare context from search results
      const context = this.prepareContext(searchResults);

      // Step 3: Generate response using Google Gemini
      const response = await this.generateResponse(message, context, searchResults);

      // Step 4: Save the conversation
      await this.saveMessage(conversationId, 'user', message);
      await this.saveMessage(
        conversationId,
        'assistant',
        response.content,
        response.citations,
        response.confidence_score
      );

      return response;

    } catch (error) {
      console.error('RAG chat error:', error);
      throw new Error(`Chat failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Send a streaming chat message
   */
  async sendMessageStreaming(
    message: string,
    conversationId: string,
    callbacks: StreamingChatResponse,
    folderId?: string
  ): Promise<void> {
    try {
      // Search for relevant context
      const searchResults = await this.vectorSearch.searchSimilar(message, {
        limit: 10,
        threshold: this.config.searchThreshold,
        folderId,
      });

      const context = this.prepareContext(searchResults);
      
      // Prepare citations
      const citations = this.prepareCitations(searchResults);
      citations.forEach(citation => callbacks.onCitation(citation));

      // Generate streaming response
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
      const result = await model.generateContentStream(prompt);

      let fullResponse = '';
      
      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        fullResponse += chunkText;
        callbacks.onChunk(chunkText);
      }

      const confidence = this.calculateConfidence(searchResults, fullResponse);
      
      const finalResponse: ChatResponse = {
        content: fullResponse,
        citations,
        confidence_score: confidence,
        search_results_count: searchResults.length,
      };

      // Save messages
      await this.saveMessage(conversationId, 'user', message);
      await this.saveMessage(
        conversationId,
        'assistant',
        fullResponse,
        citations,
        confidence
      );

      callbacks.onComplete(finalResponse);

    } catch (error) {
      console.error('Streaming chat error:', error);
      callbacks.onError(error instanceof Error ? error : new Error('Unknown error'));
    }
  }

  /**
   * Get conversation history
   */
  async getConversationHistory(conversationId: string): Promise<ChatMessage[]> {
    const { data, error } = await this.supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at');

    if (error) {
      throw new Error(`Failed to get conversation history: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Create a new conversation
   */
  async createConversation(title: string, folderId: string): Promise<string> {
    // Get current user session
    const {
      data: { session },
      error: sessionError,
    } = await this.supabase.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Not authenticated');
    }

    if (!folderId) {
      throw new Error('Folder ID is required for conversations');
    }

    const { data, error } = await this.supabase
      .from('chat_conversations')
      .insert({
        user_id: session.user.id,
        title,
        folder_id: folderId,
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to create conversation: ${error.message}`);
    }

    return data.id;
  }

  /**
   * Get or create a conversation for a folder (ensures only one conversation per folder)
   */
  async getOrCreateConversation(title: string, folderId: string, userId?: string): Promise<string> {
    let currentUserId = userId;
    
    // If userId not provided, get from session (for client-side usage)
    if (!currentUserId) {
      const {
        data: { session },
        error: sessionError,
      } = await this.supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error('Not authenticated');
      }
      currentUserId = session.user.id;
    }

    if (!folderId) {
      throw new Error('Folder ID is required for conversations');
    }

    // First, try to find existing conversations for this folder
    // Get the most recent one if multiple exist
    const { data: existingConversations, error: findError } = await this.supabase
      .from('chat_conversations')
      .select('id')
      .eq('user_id', currentUserId)
      .eq('folder_id', folderId)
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
        user_id: currentUserId,
        title,
        folder_id: folderId,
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

    return contextSections.join('\n\n');
  }

  private prepareCitations(searchResults: VectorSearchResult[]): Citation[] {
    return searchResults
      .slice(0, this.config.maxCitations)
      .map(result => ({
        transcript_id: result.transcript_id,
        transcript_title: result.transcript_title || 'Unknown Transcript',
        chunk_content: result.content,
        start_time: result.start_time,
        end_time: result.end_time,
        similarity: result.similarity,
      }));
  }

  private buildPrompt(message: string, context: string): string {
    return `You are an AI assistant that helps users understand and analyze their audio transcripts. 

Based on the following context from the user's transcripts, please answer their question accurately and helpfully:

CONTEXT:
${context}

USER QUESTION: ${message}

Please provide a comprehensive answer based on the context provided. If the context doesn't contain enough information to fully answer the question, acknowledge this limitation. Always cite specific sources when referencing information from the transcripts.

Guidelines:
- Be accurate and factual
- Reference specific sources when possible
- If uncertain, acknowledge the uncertainty
- Provide helpful insights and connections between different pieces of information
- Keep responses concise but thorough

ANSWER:`;
  }

  private async generateResponse(
    message: string,
    context: string,
    searchResults: VectorSearchResult[]
  ): Promise<ChatResponse> {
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
    const response = await result.response;
    const content = response.text();

    const citations = this.prepareCitations(searchResults);
    const confidence = this.calculateConfidence(searchResults, content);

    return {
      content,
      citations,
      confidence_score: confidence,
      search_results_count: searchResults.length,
    };
  }

  private calculateConfidence(
    searchResults: VectorSearchResult[],
    response: string
  ): number {
    if (searchResults.length === 0) {
      return 0.1; // Low confidence when no context
    }

    // Calculate confidence based on:
    // 1. Number of search results
    // 2. Average similarity of search results
    // 3. Length and completeness of response

    const avgSimilarity = searchResults.reduce((sum, result) => sum + result.similarity, 0) / searchResults.length;
    const resultCountFactor = Math.min(searchResults.length / 5, 1); // Normalize to 0-1
    const responseLengthFactor = Math.min(response.length / 200, 1); // Longer responses might be more comprehensive

    const confidence = (avgSimilarity * 0.5) + (resultCountFactor * 0.3) + (responseLengthFactor * 0.2);
    
    return Math.round(confidence * 100) / 100; // Round to 2 decimal places
  }

  private async saveMessage(
    conversationId: string,
    role: 'user' | 'assistant',
    content: string,
    citations?: Citation[],
    confidence?: number
  ): Promise<void> {
    // Get current user session
    const {
      data: { session },
      error: sessionError,
    } = await this.supabase.auth.getSession();

    if (sessionError || !session) {
      console.error('Not authenticated when saving message');
      return;
    }

    const { error } = await this.supabase
      .from('chat_messages')
      .insert({
        conversation_id: conversationId,
        user_id: session.user.id,
        role,
        content,
        citations: citations || null,
        confidence_score: confidence || null,
      });

    if (error) {
      console.error('Failed to save message:', error);
      // Don't throw here as the main chat functionality worked
    }
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.vectorSearch.dispose();
  }
}
