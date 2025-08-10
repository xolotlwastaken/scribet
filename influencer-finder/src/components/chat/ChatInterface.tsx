'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { ConversationList } from './ConversationList'
import { MessageArea } from './MessageArea'
import { useChatConversations } from '@/hooks/useChatConversations'
import { useChatMessages } from '@/hooks/useChatMessages'
import type { ConversationWithDetails } from '@/lib/chat-queries'

interface ChatInterfaceProps {
  className?: string
  initialConversationId?: string
  productProfileId?: string
  influencerProfileId?: string
}

export function ChatInterface({ className, initialConversationId, productProfileId, influencerProfileId }: ChatInterfaceProps) {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(
    initialConversationId || null
  )
  const [selectedConversation, setSelectedConversation] = useState<ConversationWithDetails | null>(null)

  // Determine user type based on which ID is provided
  const userType: 'brand' | 'influencer' = influencerProfileId ? 'influencer' : 'brand'

  const { 
    conversations, 
    loading: conversationsLoading, 
    error: conversationsError,
    createConversation,
    markAsRead
  } = useChatConversations(undefined, productProfileId)

  const {
    messages,
    loading: messagesLoading,
    isLoadingMore,
    error: messagesError,
    hasMore,
    sendMessage,
    loadMoreMessages
  } = useChatMessages(selectedConversationId)

  const handleSelectConversation = (conversation: ConversationWithDetails) => {
    setSelectedConversationId(conversation.id)
    setSelectedConversation(conversation)
    markAsRead(conversation.id)
  }

  const handleSendMessage = async (content: string, messageType: 'text' | 'file' = 'text', fileData?: { url: string; fileName: string; fileSize: number }) => {
    if (!selectedConversationId) return
    
    try {
      await sendMessage(content, messageType, fileData)
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  const handleCreateConversation = async (productProfileId: string, influencerId: string) => {
    try {
      const conversation = await createConversation(productProfileId, influencerId)
      setSelectedConversationId(conversation.id)
      // The conversation will appear in the list via real-time subscription
    } catch (error) {
      console.error('Failed to create conversation:', error)
    }
  }

  return (
    <div className={`flex h-full ${className || ''}`}>
      {/* Conversation List Sidebar */}
      <div className="w-1/3 border-r border-border">
        <ConversationList
          conversations={conversations}
          selectedConversationId={selectedConversationId}
          loading={conversationsLoading}
          error={conversationsError}
          onSelectConversation={handleSelectConversation}
          onCreateConversation={handleCreateConversation}
          userType={userType}
        />
      </div>

      {/* Message Area */}
      <div className="flex-1">
        {selectedConversation ? (
          <MessageArea
            conversation={selectedConversation}
            messages={messages}
            loading={messagesLoading}
            isLoadingMore={isLoadingMore}
            error={messagesError}
            hasMore={hasMore}
            onSendMessage={handleSendMessage}
            onLoadMore={loadMoreMessages}
            userType={userType}
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-muted/10">
            <Card className="p-8 text-center">
              <h3 className="text-lg font-semibold mb-2">Select a conversation</h3>
              <p className="text-muted-foreground">
                Choose a conversation from the sidebar to start messaging
              </p>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
