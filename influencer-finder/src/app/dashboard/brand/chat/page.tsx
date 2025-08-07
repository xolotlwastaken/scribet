'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { ChatInterface } from '@/components/chat'
import { MessageCircle, Users, Clock, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

function ChatPageContent() {
  const searchParams = useSearchParams()
  const conversationId = searchParams.get('conversation')

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Messages</h1>
          <p className="text-muted-foreground mt-2">
            Communicate directly with influencers about your collaborations
          </p>
        </div>
        
        {/* Quick Stats */}
        <div className="flex space-x-4">
          <div className="text-center">
            <div className="flex items-center space-x-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              <span className="text-2xl font-bold">--</span>
            </div>
            <p className="text-sm text-muted-foreground">Active Chats</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-green-500" />
              <span className="text-2xl font-bold">--</span>
            </div>
            <p className="text-sm text-muted-foreground">Responded</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-orange-500" />
              <span className="text-2xl font-bold">--</span>
            </div>
            <p className="text-sm text-muted-foreground">Pending</p>
          </div>
        </div>
      </div>

      {/* Features Banner */}
      <Card className="bg-gradient-to-r from-primary/10 to-blue-600/10 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg mb-2">Real-time Messaging</h3>
              <p className="text-muted-foreground">
                Connect instantly with influencers, negotiate rates, and manage collaborations all in one place.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="default" className="bg-green-500">
                <TrendingUp className="w-3 h-3 mr-1" />
                Live
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chat Interface */}
      <Card className="min-h-[600px]">
        <ChatInterface 
          className="h-[600px]" 
          initialConversationId={conversationId || undefined}
        />
      </Card>

      {/* Tips */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">💡 Messaging Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold mb-2">Best Practices</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Be clear about collaboration expectations</li>
                <li>• Respond promptly to maintain engagement</li>
                <li>• Share brand guidelines and assets</li>
                <li>• Discuss timelines and deliverables upfront</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Communication Features</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Real-time messaging and notifications</li>
                <li>• File sharing for briefs and assets</li>
                <li>• Message history for all conversations</li>
                <li>• Read receipts and typing indicators</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function BrandChatPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="h-[600px] bg-muted rounded" />
        </div>
      </div>
    }>
      <ChatPageContent />
    </Suspense>
  )
}
