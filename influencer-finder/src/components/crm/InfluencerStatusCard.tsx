'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CRMRelationship } from '@/types/influencer'
import { formatNumber } from '@/lib/utils'
import { 
  CheckCircle, 
  Users, 
  MessageCircle, 
  Clock, 
  Mail, 
  UserPlus,
  MoreHorizontal,
  Send
} from 'lucide-react'
import Image from 'next/image'
import { StatusUpdateDialog } from './StatusUpdateDialog'
import { OutreachForm } from '@/components/brand/OutreachForm'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { chatQueries } from '@/lib/chat-queries'

interface InfluencerStatusCardProps {
  relationship: CRMRelationship
  onStatusUpdate: (influencerId: string, updates: {
    status?: 'draft' | 'sent' | 'replied' | 'interested' | 'ignored'
    notes?: string | null
    message_content?: string | null
    contacted_at?: string
  }) => Promise<void>
  onViewDetails: (id: string) => void
  businessProfileId?: string
}

const STATUS_CONFIG = {
  draft: { 
    label: 'Not Contacted', 
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: Clock
  },
  sent: { 
    label: 'Reached Out', 
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: Mail
  },
  replied: { 
    label: 'Responded', 
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: MessageCircle
  },
  interested: { 
    label: 'Interested', 
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: UserPlus
  },
  ignored: { 
    label: 'No Response', 
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: Clock
  }
}

export function InfluencerStatusCard({ 
  relationship, 
  onStatusUpdate, 
  onViewDetails,
  businessProfileId 
}: InfluencerStatusCardProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [hasConversation, setHasConversation] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const router = useRouter()
  
  const { influencer } = relationship
  const statusConfig = STATUS_CONFIG[relationship.status]
  const StatusIcon = statusConfig.icon

  // Check if conversation exists for this outreach
  useEffect(() => {
    if (relationship.id && relationship.status !== 'draft') {
      checkConversation()
    }
  }, [relationship.id, relationship.status])

  const checkConversation = async () => {
    try {
      const conversations = await chatQueries.getConversations()
      const conversation = conversations.find(conv => conv.outreach_id === relationship.id)
      if (conversation) {
        setHasConversation(true)
        setConversationId(conversation.id)
      }
    } catch (error) {
      console.error('Error checking conversation:', error)
    }
  }

  const handleOpenChat = () => {
    if (conversationId) {
      router.push(`/dashboard/brand/${businessProfileId}/chat?conversation=${conversationId}`)
    } else {
      router.push(`/dashboard/brand/${businessProfileId}/chat`)
    }
  }

  const handleStatusUpdate = async (updates: {
    status?: 'draft' | 'sent' | 'replied' | 'interested' | 'ignored'
    notes?: string | null
    message_content?: string | null
    contacted_at?: string
  }) => {
    setIsUpdating(true)
    try {
      await onStatusUpdate(influencer.id, updates)
      setIsDialogOpen(false)
      // Recheck conversation after status update
      if (updates.status === 'sent') {
        setTimeout(checkConversation, 1000) // Give time for conversation to be created
      }
    } catch (error) {
      console.error('Failed to update status:', error)
    } finally {
      setIsUpdating(false)
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <>
      <Card className="h-full hover:shadow-md transition-shadow">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-4 flex-1">
              <div className="relative">
                <Image
                  src={influencer.profile_image_url || '/default-avatar.png'}
                  alt={influencer.display_name || influencer.username}
                  width={56}
                  height={56}
                  className="rounded-full"
                />
                {influencer.verified && (
                  <CheckCircle className="absolute -bottom-1 -right-1 h-4 w-4 text-blue-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-lg truncate">
                  {influencer.display_name || influencer.username}
                </CardTitle>
                <p className="text-sm text-muted-foreground">@{influencer.username}</p>
                <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
                  <div className="flex items-center">
                    <Users className="mr-1 h-4 w-4" />
                    {formatNumber(influencer.follower_count || 0)}
                  </div>
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsDialogOpen(true)}
              className="h-8 w-8 p-0"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Status Badge */}
          <div className="flex items-center justify-between">
            <Badge className={`${statusConfig.color} border`} variant="outline">
              <StatusIcon className="mr-1 h-3 w-3" />
              {statusConfig.label}
            </Badge>
            {relationship.contacted_at && (
              <span className="text-xs text-muted-foreground">
                {formatDate(relationship.contacted_at)}
              </span>
            )}
          </div>

          {/* Bio */}
          {influencer.bio && (
            <p className="text-sm line-clamp-2 text-muted-foreground">
              {influencer.bio}
            </p>
          )}

          {/* Topics */}
          {influencer.topics && influencer.topics.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {influencer.topics.slice(0, 2).map((topic) => (
                <Badge key={topic} variant="secondary" className="text-xs">
                  {topic}
                </Badge>
              ))}
              {influencer.topics.length > 2 && (
                <Badge variant="outline" className="text-xs">
                  +{influencer.topics.length - 2} more
                </Badge>
              )}
            </div>
          )}

          {/* Notes */}
          {relationship.notes && (
            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm line-clamp-2">{relationship.notes}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onViewDetails(influencer.id)}
              className="flex-1"
            >
              View Details
            </Button>
            
            {relationship.status === 'draft' ? (
              <OutreachForm
                influencer={influencer}
                businessProfileId={businessProfileId}
                onSuccess={() => {
                  // Refresh the relationship data after successful outreach
                  // This will trigger a re-fetch of CRM data in the parent component
                  window.location.reload()
                }}
                trigger={
                  <Button size="sm" className="flex-1">
                    <Send className="mr-1 h-4 w-4" />
                    Send Outreach
                  </Button>
                }
              />
            ) : (
              <>
                {hasConversation ? (
                  <Button
                    size="sm"
                    onClick={handleOpenChat}
                    className="flex-1"
                    variant="default"
                  >
                    <MessageCircle className="mr-1 h-4 w-4" />
                    Open Chat
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setIsDialogOpen(true)}
                    className="flex-1"
                    disabled={isUpdating}
                  >
                    <MessageCircle className="mr-1 h-4 w-4" />
                    Update Status
                  </Button>
                )}
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <StatusUpdateDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        relationship={relationship}
        onUpdate={handleStatusUpdate}
        isLoading={isUpdating}
      />
    </>
  )
}
