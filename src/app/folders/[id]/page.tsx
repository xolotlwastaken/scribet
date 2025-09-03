// Folder page with integrated chat

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChatInterface } from '@/components/chat/chat-interface';
import { ArrowLeft, MessageCircle, Search, FolderOpen, Plus, FileText } from 'lucide-react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/database';
import { RagChatClient, type ChatMessage } from '@/lib/chat/rag-client';
import { ClientRagChatClient } from '@/lib/chat/client-rag-client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils/cn';

interface FolderPageProps {
  params: {
    id: string;
  };
}

interface Transcript {
  id: string;
  title: string;
  duration: number;
  created_at: string;
  content: string;
}

interface Folder {
  id: string;
  name: string;
  created_at: string;
}

export default function FolderPage({ params }: FolderPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showChat = searchParams.get('chat') === 'true';
  const supabase = createClientComponentClient<Database>();
  
  const [folder, setFolder] = useState<Folder | null>(null);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Chat state
  const [ragClient, setRagClient] = useState<ClientRagChatClient | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const folderId = params.id === 'root' ? null : params.id;
  const isRootFolder = params.id === 'root';

  useEffect(() => {
    // Reset chat state when folder changes
    setConversationId(null);
    setChatMessages([]);
    setRagClient(null);
    
    loadFolderData();
  }, [params.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Initialize chat only when showChat is true and we don't have a conversation yet
    if (showChat && !conversationId && folder) {
      initializeChat();
    }
  }, [showChat, folder, conversationId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadFolderData = async () => {
    try {
      setIsLoading(true);
      
      // Load folder info (skip for root)
      if (!isRootFolder) {
        const { data: folderData, error: folderError } = await supabase
          .from('folders')
          .select('*')
          .eq('id', folderId)
          .single();

        if (folderError) throw folderError;
        setFolder(folderData);
      } else {
        setFolder({ id: 'root', name: 'All Transcripts', created_at: '' });
      }

      // Load transcripts in folder
      let transcriptQuery = supabase
        .from('transcripts')
        .select('*')
        .order('created_at', { ascending: false });

      if (isRootFolder) {
        transcriptQuery = transcriptQuery.is('folder_id', null);
      } else {
        transcriptQuery = transcriptQuery.eq('folder_id', folderId);
      }

      const { data: transcriptData, error: transcriptError } = await transcriptQuery;

      if (transcriptError) throw transcriptError;
      setTranscripts(transcriptData || []);

    } catch (err) {
      console.error('Error loading folder data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load folder');
    } finally {
      setIsLoading(false);
    }
  };

  const initializeChat = async () => {
    try {
      // Initialize client RAG client (no API key needed - uses backend)
      const client = new ClientRagChatClient();
      setRagClient(client);

      // Create or load conversation
      const title = `Chat with ${folder?.name || 'Transcripts'}`;
      // Use 'root' for root folder to maintain consistency with vector search
      const convId = await client.getOrCreateConversation(title, folderId || 'root');
      setConversationId(convId);

      // Load existing messages
      const messages = await client.getConversationHistory(convId);
      setChatMessages(messages);

    } catch (err) {
      console.error('Error initializing chat:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize chat');
    }
  };

  const handleSendMessage = useCallback(async (message: string) => {
    if (!ragClient || !conversationId) return;

    setIsChatLoading(true);
    
    try {
      const response = await ragClient.sendMessage(message, conversationId, folderId || undefined);
      
      // Reload messages to get the latest conversation
      const updatedMessages = await ragClient.getConversationHistory(conversationId);
      setChatMessages(updatedMessages);

    } catch (err) {
      console.error('Error sending message:', err);
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setIsChatLoading(false);
    }
  }, [ragClient, conversationId, folderId]);

  const filteredTranscripts = transcripts.filter(transcript =>
    transcript.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    transcript.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading folder...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="text-center py-8">
            <div className="text-red-500 mb-4">
              <FolderOpen className="w-16 h-16 mx-auto" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Link href="/dashboard">
              <Button>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <FolderOpen className="w-5 h-5 text-gray-500" />
                <h1 className="text-xl font-semibold text-gray-900">
                  {folder?.name || 'Unknown Folder'}
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant={showChat ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  const url = new URL(window.location.href);
                  if (showChat) {
                    url.searchParams.delete('chat');
                  } else {
                    url.searchParams.set('chat', 'true');
                  }
                  router.push(url.pathname + url.search);
                }}
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                {showChat ? 'Hide Chat' : 'Start Chat'}
              </Button>
              <Link href={`/record?folder=${folderId || ''}`}>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  New Recording
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className={cn('grid gap-8', showChat ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1')}>
          {/* Transcripts Panel */}
          <div className="space-y-6">
            {/* Search */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Search className="w-5 h-5 text-gray-400" />
                  <Input
                    placeholder="Search transcripts..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Transcripts List */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Transcripts ({filteredTranscripts.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {filteredTranscripts.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {searchQuery ? 'No matching transcripts' : 'No transcripts yet'}
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {searchQuery 
                        ? 'Try adjusting your search terms'
                        : 'Start by recording your first audio transcript'
                      }
                    </p>
                    {!searchQuery && (
                      <Link href={`/record?folder=${folderId || ''}`}>
                        <Button className="bg-blue-600 hover:bg-blue-700">
                          <Plus className="w-4 h-4 mr-2" />
                          Create Recording
                        </Button>
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredTranscripts.map((transcript) => (
                      <div
                        key={transcript.id}
                        className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 mb-1">
                            {transcript.title}
                          </h4>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span>Duration: {formatDuration(transcript.duration)}</span>
                            <span>•</span>
                            <span>{formatDate(transcript.created_at)}</span>
                          </div>
                        </div>
                        <Link href={`/transcripts/${transcript.id}`}>
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Chat Panel */}
          {showChat && (
            <div className="lg:sticky lg:top-8 lg:h-[calc(100vh-12rem)]">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <MessageCircle className="w-5 h-5" />
                    <span>Chat with Transcripts</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-full p-0">
                  {ragClient && conversationId ? (
                    <ChatInterface
                      messages={chatMessages}
                      onSendMessage={handleSendMessage}
                      isLoading={isChatLoading}
                      className="h-full"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Initializing chat...</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
