// Dashboard page

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic, FileText, Folder, Plus, Settings, LogOut } from 'lucide-react';
import { AuthGuard } from '@/components/auth/auth-guard';
import { useAuth } from '@/components/auth/auth-provider';
import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

function DashboardContent() {
  const { user, signOut } = useAuth();
  const [recentRecordings] = useState([
    {
      id: '1',
      title: 'Project Meeting',
      duration: 1847, // seconds
      createdAt: new Date('2024-01-15'),
      transcriptionStatus: 'completed',
    },
    {
      id: '2', 
      title: 'Interview Notes',
      duration: 2341,
      createdAt: new Date('2024-01-14'),
      transcriptionStatus: 'processing',
    },
    {
      id: '3',
      title: 'Lecture Recording',
      duration: 3621,
      createdAt: new Date('2024-01-13'),
      transcriptionStatus: 'completed',
    },
  ]);

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50';
      case 'processing':
        return 'text-yellow-600 bg-yellow-50';
      case 'failed':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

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
        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link href="/record">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center p-6">
                <div className="bg-blue-100 p-3 rounded-full mr-4">
                  <Mic className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Start Recording</h3>
                  <p className="text-sm text-gray-600">Record new audio</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/transcripts">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center p-6">
                <div className="bg-green-100 p-3 rounded-full mr-4">
                  <FileText className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">View Transcripts</h3>
                  <p className="text-sm text-gray-600">Browse all transcripts</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/folders">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="flex items-center p-6">
                <div className="bg-purple-100 p-3 rounded-full mr-4">
                  <Folder className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Manage Folders</h3>
                  <p className="text-sm text-gray-600">Organize recordings</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Recent Recordings */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Recordings</CardTitle>
              <Button variant="outline" size="sm">
                <Plus className="w-4 h-4 mr-2" />
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentRecordings.length === 0 ? (
              <div className="text-center py-8">
                <Mic className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No recordings yet</h3>
                <p className="text-gray-600 mb-4">
                  Start by creating your first audio recording
                </p>
                <Link href="/record">
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    <Mic className="w-4 h-4 mr-2" />
                    Start Recording
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentRecordings.map((recording) => (
                  <div
                    key={recording.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="bg-blue-100 p-2 rounded-full">
                        <FileText className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900">{recording.title}</h4>
                        <div className="flex items-center space-x-3 text-sm text-gray-500">
                          <span>Duration: {formatDuration(recording.duration)}</span>
                          <span>•</span>
                          <span>{recording.createdAt.toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span
                        className={cn(
                          'px-2 py-1 rounded-full text-xs font-medium',
                          getStatusColor(recording.transcriptionStatus)
                        )}
                      >
                        {recording.transcriptionStatus === 'completed' && 'Transcribed'}
                        {recording.transcriptionStatus === 'processing' && 'Processing...'}
                        {recording.transcriptionStatus === 'failed' && 'Failed'}
                      </span>
                      <Link href={`/transcripts/${recording.id}`}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-blue-600 mb-1">3</div>
              <div className="text-sm text-gray-600">Total Recordings</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-green-600 mb-1">2h 15m</div>
              <div className="text-sm text-gray-600">Total Duration</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-purple-600 mb-1">2</div>
              <div className="text-sm text-gray-600">Folders</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-orange-600 mb-1">0</div>
              <div className="text-sm text-gray-600">Chat Sessions</div>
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
