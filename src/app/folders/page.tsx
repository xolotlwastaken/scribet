// Dashboard page - now showing folders content

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Mic, Settings, LogOut, FolderOpen, Plus, Search, Calendar, FileText } from 'lucide-react';
import { AuthGuard } from '@/components/auth/auth-guard';
import { useAuth } from '@/components/auth/auth-provider';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/database';
import Link from 'next/link';

interface Folder {
  id: string;
  name: string;
  created_at: string;
  transcript_count?: number;
}

function DashboardContent() {
  const { user, signOut } = useAuth();
  const supabase = createClientComponentClient<Database>();
  
  const [folders, setFolders] = useState<Folder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  useEffect(() => {
    loadFolders();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadFolders = async () => {
    try {
      setIsLoading(true);
      
      // Load folders with transcript counts
      const { data: foldersData, error: foldersError } = await supabase
        .from('folders')
        .select(`
          *,
          transcripts(count)
        `)
        .order('created_at', { ascending: false });

      if (foldersError) throw foldersError;

      // Transform data to include transcript counts
      const foldersWithCounts = foldersData?.map(folder => ({
        ...folder,
        transcript_count: folder.transcripts?.[0]?.count || 0
      })) || [];

      setFolders(foldersWithCounts);

    } catch (err) {
      console.error('Error loading folders:', err);
      setError(err instanceof Error ? err.message : 'Failed to load folders');
    } finally {
      setIsLoading(false);
    }
  };

  const createFolder = async () => {
    if (!newFolderName.trim() || !user) return;

    try {
      const { data, error } = await supabase
        .from('folders')
        .insert([
          {
            user_id: user.id,
            name: newFolderName.trim()
          }
        ])
        .select()
        .single();

      if (error) throw error;

      // Add to local state
      setFolders(prev => [{ ...data, transcript_count: 0 }, ...prev]);
      setNewFolderName('');
      setIsCreating(false);

    } catch (err) {
      console.error('Error creating folder:', err);
      setError(err instanceof Error ? err.message : 'Failed to create folder');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      createFolder();
    } else if (e.key === 'Escape') {
      setIsCreating(false);
      setNewFolderName('');
    }
  };

  const filteredFolders = folders.filter(folder =>
    folder.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-6xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Scribet</h1>
                <p className="text-gray-600">Audio transcription and AI chat</p>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-600">
                  {user?.email}
                </span>
                <Button variant="outline" size="sm">
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => signOut()}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
                <Link href="/record">
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Mic className="w-4 h-4 mr-2" />
                    New Recording
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading folders...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-6xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Scribet</h1>
                <p className="text-gray-600">Audio transcription and AI chat</p>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-600">
                  {user?.email}
                </span>
                <Button variant="outline" size="sm">
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => signOut()}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
                <Link href="/record">
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Mic className="w-4 h-4 mr-2" />
                    New Recording
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-center min-h-[calc(100vh-120px)]">
          <Card className="max-w-md mx-auto">
            <CardContent className="text-center py-8">
              <div className="text-red-500 mb-4">
                <FolderOpen className="w-16 h-16 mx-auto" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
              <p className="text-gray-600 mb-4">{error}</p>
              <Button onClick={() => window.location.reload()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Scribet</h1>
              <p className="text-gray-600">Audio transcription and AI chat</p>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-sm text-gray-600">
                {user?.email}
              </span>
              <Button variant="outline" size="sm">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => signOut()}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
              <Link href="/record">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Mic className="w-4 h-4 mr-2" />
                  New Recording
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Header Actions */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Your Folders</h2>
            <Button
              onClick={() => setIsCreating(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Folder
            </Button>
          </div>

          {/* Search */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Search className="w-5 h-5 text-gray-400" />
                <Input
                  placeholder="Search folders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1"
                />
              </div>
            </CardContent>
          </Card>

          {/* Create Folder */}
          {isCreating && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <FolderOpen className="w-5 h-5 text-blue-600" />
                  <Input
                    placeholder="Enter folder name..."
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={handleKeyPress}
                    className="flex-1 bg-white"
                    autoFocus
                  />
                  <Button
                    onClick={createFolder}
                    disabled={!newFolderName.trim()}
                    size="sm"
                  >
                    Create
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsCreating(false);
                      setNewFolderName('');
                    }}
                    size="sm"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Root Folder */}
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-gray-100 rounded-lg">
                    <FolderOpen className="w-6 h-6 text-gray-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      All Transcripts
                    </h3>
                    <p className="text-sm text-gray-600">
                      Uncategorized transcripts and recordings
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="flex items-center text-sm text-gray-500">
                      <FileText className="w-4 h-4 mr-1" />
                      <span>Root folder</span>
                    </div>
                  </div>
                  <Link href="/folders/root">
                    <Button variant="outline">
                      Open
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Folders List */}
          <Card>
            <CardHeader>
              <CardTitle>
                Your Folders ({filteredFolders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {filteredFolders.length === 0 ? (
                <div className="text-center py-8">
                  <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {searchQuery ? 'No matching folders' : 'No folders yet'}
                  </h3>
                  <p className="text-gray-600 mb-4">
                    {searchQuery 
                      ? 'Try adjusting your search terms'
                      : 'Create your first folder to organize your transcripts'
                    }
                  </p>
                  {!searchQuery && (
                    <Button
                      onClick={() => setIsCreating(true)}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create Folder
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredFolders.map((folder) => (
                    <div
                      key={folder.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <FolderOpen className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">
                            {folder.name}
                          </h4>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <div className="flex items-center">
                              <FileText className="w-4 h-4 mr-1" />
                              <span>{folder.transcript_count || 0} transcripts</span>
                            </div>
                            <span>•</span>
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 mr-1" />
                              <span>{formatDate(folder.created_at)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <Link href={`/folders/${folder.id}`}>
                        <Button variant="outline">
                          Open
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthGuard requireAuth={true}>
      <DashboardContent />
    </AuthGuard>
  );
}
