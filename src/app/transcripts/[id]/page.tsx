// Transcript viewer page

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { ArrowLeft, Download, MessageCircle, Clock, Folder, FolderOpen, X } from 'lucide-react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/database';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils/cn';

interface TranscriptPageProps {
  params: {
    id: string;
  };
}

interface Transcript {
  id: string;
  title: string;
  content: string;
  duration: number;
  created_at: string;
  updated_at: string;
  folder_id: string | null;
  folders?: {
    name: string;
  } | null;
}

export default function TranscriptPage({ params }: TranscriptPageProps) {
  const router = useRouter();
  const supabase = createClientComponentClient<Database>();
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [folders, setFolders] = useState<{ id: string; name: string }[]>([]);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    async function loadTranscript() {
      try {
        const { data, error } = await supabase
          .from('transcripts')
          .select(`
            *,
            folders(name)
          `)
          .eq('id', params.id)
          .single();

        if (error) {
          throw error;
        }

        if (!data) {
          throw new Error('Transcript not found');
        }

        setTranscript(data);
      } catch (err) {
        console.error('Error loading transcript:', err);
        setError(err instanceof Error ? err.message : 'Failed to load transcript');
      } finally {
        setIsLoading(false);
      }
    }

    loadTranscript();
  }, [params.id, supabase]);

  // Load folders for move dropdown
  useEffect(() => {
    async function loadFolders() {
      try {
        const { data, error } = await supabase
          .from('folders')
          .select('id, name')
          .order('name');

        if (error) {
          console.error('Error loading folders:', error);
          return;
        }

        setFolders(data || []);
      } catch (err) {
        console.error('Error loading folders:', err);
      }
    }

    loadFolders();
  }, [supabase]);

  const handleMoveTranscript = async () => {
    if (!transcript) return;
    
    setIsMoving(true);
    try {
      const response = await fetch(`/api/transcripts/${transcript.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          folder_id: selectedFolderId || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to move transcript');
      }

      const result = await response.json();
      setTranscript(result.transcript);
      setShowMoveModal(false);
      setSelectedFolderId('');
    } catch (err) {
      console.error('Error moving transcript:', err);
      setError(err instanceof Error ? err.message : 'Failed to move transcript');
    } finally {
      setIsMoving(false);
    }
  };

  const openMoveModal = () => {
    setSelectedFolderId(transcript?.folder_id || '');
    setShowMoveModal(true);
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDownload = () => {
    if (!transcript) return;
    
    const content = `${transcript.title}\n${transcript.content}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${transcript.title.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading transcript...</p>
        </div>
      </div>
    );
  }

  if (error || !transcript) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="text-center py-8">
            <div className="text-red-500 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {error === 'Transcript not found' ? 'Transcript Not Found' : 'Error Loading Transcript'}
            </h3>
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
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              {transcript.folder_id && transcript.folders && (
                <div className="flex items-center text-sm text-gray-500">
                  <Folder className="w-4 h-4 mr-1" />
                  {transcript.folders.name}
                </div>
              )}
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => router.push(`/folders/${transcript.folder_id || 'root'}?chat=true`)}
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Chat with Transcript
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Transcript Header */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl mb-2">{transcript.title}</CardTitle>
                <div className="flex items-center space-x-6 text-sm text-gray-500">
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    Duration: {formatDuration(transcript.duration)}
                  </div>
                  <div>
                    Created: {formatDate(transcript.created_at)}
                  </div>
                  {transcript.updated_at !== transcript.created_at && (
                    <div>
                      Updated: {formatDate(transcript.updated_at)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Transcript Content */}
        <Card>
          <CardHeader>
            <CardTitle>Transcript</CardTitle>
          </CardHeader>
          <CardContent>
            {transcript.content ? (
              <div className="prose max-w-none">
                <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
                  {transcript.content}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Transcript Available</h3>
                <p className="text-gray-600 mb-4">
                  The transcription is still being processed or may have failed.
                </p>
                <Button
                  variant="outline"
                  onClick={() => window.location.reload()}
                >
                  Refresh Page
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Future: Transcript Chunks and Timestamps */}
        {transcript.content && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Button 
                  variant="outline" 
                  className="justify-start"
                  onClick={() => router.push(`/folders/${transcript.folder_id || 'root'}?chat=true`)}
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Start Chat Session
                </Button>
                <Button variant="outline" className="justify-start" onClick={handleDownload}>
                  <Download className="w-4 h-4 mr-2" />
                  Export as Text
                </Button>
                <Button 
                  variant="outline" 
                  className="justify-start"
                  onClick={openMoveModal}
                >
                  <FolderOpen className="w-4 h-4 mr-2" />
                  Move to Folder
                </Button>
                <Button 
                  variant="outline" 
                  className="justify-start"
                  onClick={() => router.push(`/record?folder=${transcript.folder_id || ''}`)}
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Record Another
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Move to Folder Modal */}
      {showMoveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Move to Folder</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMoveModal(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Destination Folder
                </label>
                <Select
                  value={selectedFolderId}
                  onChange={(e) => setSelectedFolderId(e.target.value)}
                >
                  <option value="">Root (No Folder)</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </Select>
              </div>
              
              {transcript?.folder_id && (
                <div className="text-sm text-gray-600">
                  Currently in: {transcript.folders?.name || 'Unknown Folder'}
                </div>
              )}
              
              <div className="flex justify-end space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setShowMoveModal(false)}
                  disabled={isMoving}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleMoveTranscript}
                  disabled={isMoving}
                >
                  {isMoving ? 'Moving...' : 'Move'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
