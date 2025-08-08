'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { MessageCircle, Search, Plus, Clock } from 'lucide-react'
import type { ConversationWithDetails } from '@/lib/chat-queries'

interface ConversationListProps {
  conversations: ConversationWithDetails[]
  selectedConversationId: string | null
  loading: boolean
  error: string | null
  onSelectConversation: (conversation: ConversationWithDetails) => void
  onCreateConversation: (productProfileId: string, influencerId: string) => void
  userType?: 'brand' | 'influencer' // Add user type to determine display logic
}

export function ConversationList({
  conversations,
  selectedConversationId,
  loading,
  error,
  onSelectConversation,
  onCreateConversation,
  userType = 'brand'
}: ConversationListProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredConversations = conversations.filter(conversation => {
    if (!searchQuery) return true
    
    // Search by company name or influencer name
    const searchTerm = searchQuery.toLowerCase()
    const companyName = conversation.product_profile?.company_name?.toLowerCase() || ''
    const influencerName = conversation.influencer?.display_name?.toLowerCase() || ''
    
    return companyName.includes(searchTerm) || influencerName.includes(searchTerm)
  })

  const formatTimeAgo = (timestamp: string | null) => {
    if (!timestamp) return ''
    
    const now = new Date()
    const messageTime = new Date(timestamp)
    const diffInHours = Math.abs(now.getTime() - messageTime.getTime()) / (1000 * 60 * 60)
    
    if (diffInHours < 1) {
      return 'Just now'
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`
    } else {
      return `${Math.floor(diffInHours / 24)}d ago`
    }
  }

  const getConversationName = (conversation: ConversationWithDetails) => {
    if (userType === 'influencer') {
      // For influencers, show product/company name
      return conversation.product_profile?.company_name || 'Unknown Company'
    } else {
      // For brand users, show influencer name
      return conversation.influencer?.display_name || 'Unknown Influencer'
    }
  }

  const getConversationAvatar = (conversation: ConversationWithDetails) => {
    if (userType === 'influencer') {
      // For influencers, we could show company logo, but since we don't have it, return null
      return null
    } else {
      // For brand users, show influencer avatar
      return conversation.influencer?.avatar_url || null
    }
  }

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Messages
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-3 animate-pulse">
                <div className="w-12 h-12 bg-muted rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Messages
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-destructive mb-4">{error}</p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Messages
          </div>
          <Button size="sm" variant="outline">
            <Plus className="w-4 h-4" />
          </Button>
        </CardTitle>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {filteredConversations.length === 0 ? (
          <div className="p-6 text-center">
            <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-semibold mb-2">No conversations yet</h3>
            <p className="text-sm text-muted-foreground">
              {userType === 'influencer' 
                ? 'Wait for brands to reach out or start conversations'
                : 'Start reaching out to influencers to begin conversations'
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredConversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`p-4 cursor-pointer hover:bg-muted/50 transition-colors ${
                  selectedConversationId === conversation.id ? 'bg-muted border-r-2 border-primary' : ''
                }`}
                onClick={() => onSelectConversation(conversation)}
              >
                <div className="flex items-start space-x-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={getConversationAvatar(conversation) || undefined} />
                    <AvatarFallback>
                      {getConversationName(conversation).slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-semibold truncate">
                        {getConversationName(conversation)}
                      </h4>
                      {conversation.last_message_at && (
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Clock className="w-3 h-3 mr-1" />
                          {formatTimeAgo(conversation.last_message_at)}
                        </div>
                      )}
                    </div>
                    
                    <p className="text-sm text-muted-foreground truncate mb-2">
                      {'Click to start conversation'}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="text-xs">
                        {userType === 'influencer' 
                          ? (conversation.influencer?.display_name || 'Influencer Chat')
                          : (conversation.product_profile?.company_name || 'Product Chat')
                        }
                      </Badge>
                      
                      {conversation.unread_count && conversation.unread_count > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {conversation.unread_count}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
