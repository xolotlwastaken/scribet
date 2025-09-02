// Chat interface component

'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Send, Bot, User, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { ChatMessage, Citation } from '@/lib/chat/rag-client';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
  className?: string;
}

export function ChatInterface({
  messages,
  onSendMessage,
  isLoading = false,
  className,
}: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when not loading
  useEffect(() => {
    if (!isLoading) {
      inputRef.current?.focus();
    }
  }, [isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmedMessage = inputValue.trim();
    if (!trimmedMessage || isLoading) return;

    onSendMessage(trimmedMessage);
    setInputValue('');
    setIsTyping(true);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Stop typing indicator when assistant responds
  useEffect(() => {
    if (messages.length > 0 && messages[messages.length - 1].role === 'assistant') {
      setIsTyping(false);
    }
  }, [messages]);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <Bot className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Start a conversation
            </h3>
            <p className="text-gray-600">
              Ask questions about your transcripts and get intelligent answers with citations.
            </p>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            
            {/* Typing Indicator */}
            {(isTyping || isLoading) && (
              <div className="flex items-start space-x-3">
                <div className="bg-blue-100 p-2 rounded-full">
                  <Bot className="w-5 h-5 text-blue-600" />
                </div>
                <div className="bg-gray-100 rounded-lg px-4 py-2 max-w-xs">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t bg-white p-4">
        <form onSubmit={handleSubmit} className="flex space-x-2">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask a question about your transcripts..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

interface MessageBubbleProps {
  message: ChatMessage;
}

function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex items-start space-x-3', isUser ? 'flex-row-reverse space-x-reverse' : '')}>
      {/* Avatar */}
      <div className={cn(
        'p-2 rounded-full',
        isUser ? 'bg-blue-600' : 'bg-blue-100'
      )}>
        {isUser ? (
          <User className={cn('w-5 h-5', isUser ? 'text-white' : 'text-blue-600')} />
        ) : (
          <Bot className="w-5 h-5 text-blue-600" />
        )}
      </div>

      {/* Message Content */}
      <div className={cn(
        'flex-1 max-w-2xl',
        isUser ? 'text-right' : 'text-left'
      )}>
        <div className={cn(
          'rounded-lg px-4 py-2',
          isUser
            ? 'bg-blue-600 text-white'
            : 'bg-gray-100 text-gray-900'
        )}>
          <div className="whitespace-pre-wrap">{message.content}</div>
          
          {/* Timestamp */}
          <div className={cn(
            'text-xs mt-1 opacity-70',
            isUser ? 'text-blue-100' : 'text-gray-500'
          )}>
            {new Date(message.created_at).toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit',
              hour12: true 
            })}
          </div>
        </div>

        {/* Citations */}
        {!isUser && message.citations && message.citations.length > 0 && (
          <div className="mt-3 space-y-2">
            <div className="text-sm font-medium text-gray-700">Sources:</div>
            {message.citations.map((citation, index) => (
              <CitationCard key={index} citation={citation} index={index} />
            ))}
          </div>
        )}

        {/* Confidence Score */}
        {!isUser && message.confidence_score !== undefined && (
          <div className="mt-2 flex items-center text-xs text-gray-500">
            <div className="mr-2">Confidence:</div>
            <div className="flex-1 bg-gray-200 rounded-full h-1.5">
              <div
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  message.confidence_score >= 0.8 ? 'bg-green-500' :
                  message.confidence_score >= 0.6 ? 'bg-yellow-500' :
                  'bg-red-500'
                )}
                style={{ width: `${(message.confidence_score || 0) * 100}%` }}
              />
            </div>
            <div className="ml-2">{Math.round((message.confidence_score || 0) * 100)}%</div>
          </div>
        )}
      </div>
    </div>
  );
}

interface CitationCardProps {
  citation: Citation;
  index: number;
}

function CitationCard({ citation, index }: CitationCardProps) {
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleCitationClick = () => {
    // Navigate to transcript with timestamp
    window.open(`/transcripts/${citation.transcript_id}?t=${citation.start_time}`, '_blank');
  };

  return (
    <Card className="border border-gray-200 hover:border-blue-300 transition-colors cursor-pointer">
      <CardContent className="p-3" onClick={handleCitationClick}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-1">
              <span className="text-xs font-medium text-blue-600">
                Source {index + 1}
              </span>
              <span className="text-xs text-gray-500">
                {citation.transcript_title}
              </span>
              <ExternalLink className="w-3 h-3 text-gray-400" />
            </div>
            
            <div className="text-sm text-gray-700 line-clamp-2 mb-2">
              {citation.chunk_content}
            </div>
            
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>
                {formatTime(citation.start_time)} - {formatTime(citation.end_time)}
              </span>
              <span className="text-blue-600">
                {Math.round(citation.similarity * 100)}% match
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
