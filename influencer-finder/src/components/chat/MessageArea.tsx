'use client'

import { useState, useEffect } from 'react'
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
  isLoadingMore: boolean
  onSendMessage: (content: string, messageType?: 'text' | 'file', fileData?: { url: string; fileName: string; fileSize: number }) => Promise<void>
  onLoadMore: () => Promise<void>
  userType?: 'brand' | 'influencer' // Add user type to determine display context
}

export function MessageArea({
  conversation,
  messages,
  loading,
  error,
  hasMore,
  isLoadingMore,
  onSendMessage,
  onLoadMore,
  userType = 'brand'
}: MessageAreaProps) {

  const getConversationTitle = () => {
    if (userType === 'influencer') {
      // For influencers, show product name (company_name represents the product/business)
      return conversation.product_profile?.company_name || 'Unknown Product'
    } else {
      // For brand users, show influencer name
      return conversation.influencer?.display_name || 'Unknown Influencer'
    }
  }

  const getConversationAvatar = () => {
    if (userType === 'influencer') {
      // For influencers, could show company logo, but we don't have it, return null
      return null
    } else {
      // For brand users, show influencer avatar
      return conversation.influencer?.avatar_url || null
    }
  }

  const getConversationSubtitle = () => {
    if (userType === 'influencer') {
      // For influencers, show industry
      return conversation.product_profile?.industry || 'Unknown Industry'
    } else {
      // For brand users, show product context
      return `Product: ${conversation.product_profile?.company_name || 'Unknown'}`
    }
  }

  const handleSendMessage = async (content: string, messageType: 'text' | 'file' = 'text', fileData?: { url: string; fileName: string; fileSize: number }) => {
    try {
      if (messageType === 'file' && fileData) {
        await onSendMessage(content, messageType, fileData)
      } else {
        await onSendMessage(content)
      }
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
                {userType === 'influencer' ? 'Brand Partnership' : 'Influencer Chat'}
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
                  onClick={onLoadMore}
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
          conversationId={conversation.id}
        />
      </div>
    </div>
  )
}
