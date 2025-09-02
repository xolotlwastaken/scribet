// Chat and RAG related types

export interface Citation {
  transcript_id: string;
  transcript_title: string;
  start_time: number;
  end_time: number;
  content: string;
  relevance_score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  confidence_score?: number;
  created_at: string;
}

export interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
  isStreaming: boolean;
  error: string | null;
}

export interface RAGContext {
  query: string;
  folder_id: string;
  similarity_threshold: number;
  max_results: number;
}

export interface RAGResponse {
  response: string;
  citations: Citation[];
  confidence_score: number;
  processing_time: number;
}

export interface StreamingChatResponse {
  type: 'content' | 'citation' | 'error' | 'done';
  data: string | Citation | Error;
}
