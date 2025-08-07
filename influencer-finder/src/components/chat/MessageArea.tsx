'use client'

import { useState, useRef, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Send, MoreVertical, ArrowUp, Clock } from 'lucide-react'
import type { ConversationWithDetails, MessageWithDetails } from '@/lib/chat-queries'
import { MessageList } from './MessageList'
import { MessageInput } from './MessageInput'

interface MessageAreaProps {
  conversation: ConversationWithDetails
  messages: MessageWithDetails[]
  loading: boolean
  error: string | null
  hasMore: boolean
  onSendMessage: (content: string) => Promise<void>
  onLoadMore: () => Promise<void>
}

export function MessageArea({
  conversation,
  messages,
  loading,
  error,
  hasMore,
  onSendMessage,
  onLoadMore
}: MessageAreaProps) {
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  const getConversationTitle = () => {
    return conversation.outreach.business_profile?.company_name || 
           conversation.outreach.influencer?.display_name || 
           'Unknown Conversation'
  }

  const getConversationAvatar = () => {
    return conversation.outreach.business_profile?.logo_url || 
           conversation.outreach.influencer?.avatar_url || 
           null
  }

  const getConversationSubtitle = () => {
    if (conversation.outreach.business_profile) {
      return `Brand: ${conversation.outreach.business_profile.company_name}`
    } else if (conversation.outreach.influencer) {
      const platformData = conversation.outreach.influencer.platform_data
      const platform = platformData?.platform || 'Unknown Platform'
      return `Influencer: ${platform}`
    }
    return 'Direct Message'
  }

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return
    
    setIsLoadingMore(true)
    try {
      await onLoadMore()
    } catch (error) {
      console.error('Failed to load more messages:', error)
    } finally {
      setIsLoadingMore(false)
    }
  }

  const handleSendMessage = async (content: string) => {
    try {
      await onSendMessage(content)
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <Card className="border-b border-border rounded-none">
        <CardHeader className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar className="w-10 h-10">
                <AvatarImage src={getConversationAvatar() || undefined} />
                <AvatarFallback>
                  {getConversationTitle().slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              
              <div>
                <CardTitle className="text-lg">{getConversationTitle()}</CardTitle>
                <p className="text-sm text-muted-foreground">{getConversationSubtitle()}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="text-xs">
                {conversation.outreach.influencer ? 'Brand Chat' : 'Influencer Chat'}
              </Badge>
              <Button variant="ghost" size="sm">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Messages Area */}
      <div className="flex-1 relative">
        {error ? (
          <div className="flex items-center justify-center h-full">
            <Card className="p-6 text-center">
              <p className="text-destructive mb-4">{error}</p>
              <Button variant="outline" onClick={() => window.location.reload()}>
                Retry
              </Button>
            </Card>
          </div>
        ) : (
          <>
            {/* Load More Button */}
            {hasMore && (
              <div className="p-4 text-center border-b border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                >
                  {isLoadingMore ? (
                    <>Loading...</>
                  ) : (
                    <>
                      <ArrowUp className="w-4 h-4 mr-2" />
                      Load older messages
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Message List */}
            <MessageList 
              messages={messages} 
              loading={loading && messages.length === 0}
              conversationId={conversation.id}
            />
          </>
        )}
      </div>

      {/* Message Input */}
      <div className="border-t border-border">
        <MessageInput 
          onSendMessage={handleSendMessage}
          disabled={loading}
          placeholder={`Message ${getConversationTitle()}...`}
        />
      </div>
    </div>
  )
}
