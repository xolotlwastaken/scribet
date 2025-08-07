'use client'

import { useEffect, useRef } from 'react'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Clock, Edit3 } from 'lucide-react'
import type { MessageWithDetails } from '@/lib/chat-queries'

interface MessageListProps {
  messages: MessageWithDetails[]
  loading: boolean
  conversationId: string
}

export function MessageList({ messages, loading, conversationId }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  const formatMessageTime = (timestamp: string) => {
    const messageDate = new Date(timestamp)
    const now = new Date()
    const isToday = messageDate.toDateString() === now.toDateString()
    
    if (isToday) {
      return messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else {
      return messageDate.toLocaleDateString([], { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit', 
        minute: '2-digit' 
      })
    }
  }

  const groupMessagesByDate = (messages: MessageWithDetails[]) => {
    const groups: { [key: string]: MessageWithDetails[] } = {}
    
    messages.forEach(message => {
      const dateKey = new Date(message.created_at).toDateString()
      if (!groups[dateKey]) {
        groups[dateKey] = []
      }
      groups[dateKey].push(message)
    })
    
    return groups
  }

  const formatDateHeader = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    } else {
      return date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
    }
  }

  if (loading) {
    return (
      <div className="flex-1 p-6 space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex space-x-3 animate-pulse">
            <div className="w-8 h-8 bg-muted rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-muted rounded w-1/4" />
              <div className="h-12 bg-muted rounded w-3/4" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Card className="p-8 text-center">
          <h3 className="font-semibold mb-2">No messages yet</h3>
          <p className="text-sm text-muted-foreground">
            Send a message to start the conversation
          </p>
        </Card>
      </div>
    )
  }

  const messageGroups = groupMessagesByDate(messages)

  return (
    <div 
      ref={scrollAreaRef}
      className="flex-1 overflow-y-auto p-4 space-y-6"
    >
      {Object.entries(messageGroups).map(([dateString, dateMessages]) => (
        <div key={dateString}>
          {/* Date Header */}
          <div className="flex justify-center mb-4">
            <Badge variant="secondary" className="text-xs">
              {formatDateHeader(dateString)}
            </Badge>
          </div>

          {/* Messages for this date */}
          <div className="space-y-4">
            {dateMessages.map((message, index) => {
              const isConsecutive = index > 0 && 
                dateMessages[index - 1].sender_id === message.sender_id &&
                new Date(message.created_at).getTime() - new Date(dateMessages[index - 1].created_at).getTime() < 300000 // 5 minutes

              return (
                <div key={message.id} className="flex space-x-3">
                  {/* Avatar (only show for first message in sequence) */}
                  <div className="w-8">
                    {!isConsecutive && (
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={message.sender_avatar || undefined} />
                        <AvatarFallback className="text-xs">
                          {message.sender_name?.slice(0, 2).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>

                  {/* Message Content */}
                  <div className="flex-1 max-w-lg">
                    {/* Sender name and time (only for first message in sequence) */}
                    {!isConsecutive && (
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm font-semibold">
                          {message.sender_name || 'Unknown User'}
                        </span>
                        <Badge 
                          variant={message.sender_type === 'brand' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {message.sender_type === 'brand' ? 'Brand' : 'Influencer'}
                        </Badge>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Clock className="w-3 h-3 mr-1" />
                          {formatMessageTime(message.created_at)}
                        </div>
                      </div>
                    )}

                    {/* Message bubble */}
                    <div 
                      className={`rounded-lg p-3 ${
                        message.sender_type === 'brand' 
                          ? 'bg-primary text-primary-foreground ml-0' 
                          : 'bg-muted'
                      }`}
                    >
                      {message.message_type === 'system' ? (
                        <p className="text-sm italic text-muted-foreground text-center">
                          {message.content}
                        </p>
                      ) : message.message_type === 'file' ? (
                        <div>
                          <p className="text-sm mb-2">{message.content}</p>
                          {message.file_url && (
                            <a 
                              href={message.file_url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-sm underline hover:no-underline"
                            >
                              📎 {message.file_name || 'Download file'}
                              {message.file_size && (
                                <span className="text-xs ml-1">
                                  ({(message.file_size / 1024).toFixed(1)} KB)
                                </span>
                              )}
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {message.content}
                        </p>
                      )}

                      {/* Edited indicator */}
                      {message.is_edited && (
                        <div className="flex items-center mt-1 text-xs opacity-70">
                          <Edit3 className="w-3 h-3 mr-1" />
                          <span>edited</span>
                          {message.edited_at && (
                            <span className="ml-1">
                              {formatMessageTime(message.edited_at)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Time for consecutive messages */}
                    {isConsecutive && (
                      <div className="flex items-center mt-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3 mr-1" />
                        {formatMessageTime(message.created_at)}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
      
      {/* Scroll anchor */}
      <div ref={messagesEndRef} />
    </div>
  )
}
