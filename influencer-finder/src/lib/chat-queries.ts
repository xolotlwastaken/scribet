import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'

type ChatConversation = Database['public']['Tables']['chat_conversations']['Row']
type ChatMessage = Database['public']['Tables']['chat_messages']['Row']

export interface ConversationWithDetails extends ChatConversation {
  product_profile: {
    company_name: string
    industry: string | null
    logo_url: string | null
    brand_user: {
      name: string | null
      avatar_url: string | null
    }
  }
  influencer: {
    display_name: string
    avatar_url: string | null
    platform_data: any
  }
  unread_count?: number
}

export interface MessageWithDetails extends ChatMessage {
  sender_name?: string
  sender_avatar?: string
}

export class ChatQueries {
  private supabase = createClient()

  async getConversations(productProfileId?: string): Promise<ConversationWithDetails[]> {
    try {
      console.log('Getting conversations for product profile:', productProfileId)
      
      // Build URL with query parameters
      const url = new URL('/api/chat/conversations', window.location.origin)
      if (productProfileId) {
        url.searchParams.set('product_profile_id', productProfileId)
      }

      const response = await fetch(url.toString())
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch conversations')
      }

      const { conversations } = await response.json()
      console.log('Conversations found:', conversations?.length || 0)
      console.log('Raw conversations from API:', JSON.stringify(conversations?.slice(0, 2), null, 2))

      if (!conversations || conversations.length === 0) {
        return []
      }

      // Transform the data to match our interface
      const result = conversations.map((conv: any) => {
        const productProfile = Array.isArray(conv.business_profiles) 
          ? conv.business_profiles[0] 
          : conv.business_profiles
        
        const influencer = Array.isArray(conv.influencers) 
          ? conv.influencers[0] 
          : conv.influencers
        
        // Debug log to see what we're getting
        if (!productProfile?.company_name) {
          console.log('Missing company name for conversation:', conv.id, 'productProfile:', productProfile)
        }
          
        return {
          ...conv,
          product_profile: {
            company_name: productProfile?.company_name || 'Unknown Company',
            industry: productProfile?.industry || null,
            logo_url: null, // No logo_url column in business_profiles
            brand_user: {
              name: 'Me', // We'll need to fetch this separately if needed
              avatar_url: null    // We'll need to fetch this separately if needed
            }
          },
          influencer: {
            display_name: influencer?.display_name || 'Unknown Influencer',
            avatar_url: influencer?.profile_image_url || null,
            platform_data: null // No platform_data column in influencers table
          }
        }
      })

      console.log('Final transformed result:', result.length)
      return result as ConversationWithDetails[]

    } catch (error) {
      console.error('Error fetching conversations:', error)
      throw error
    }
  }

  async getConversation(conversationId: string): Promise<ConversationWithDetails | null> {
    try {
      const { data: { user } } = await this.supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Check user type from metadata
      const userType = user.user_metadata?.user_type as 'brand' | 'influencer' | undefined
      const isInfluencer = userType === 'influencer'

      let influencerId = null
      if (isInfluencer) {
        const { data: influencerProfile } = await this.supabase
          .from('influencers')
          .select('id')
          .eq('id', user.id)
          .maybeSingle()

        if (influencerProfile) {
          influencerId = influencerProfile.id
        } else {
          return null // No access if no influencer profile
        }
      }

      // Get the conversation with related data
      let conversationQuery = this.supabase
        .from('chat_conversations')
        .select(`
          *,
          business_profiles!product_profile_id(
            company_name,
            industry,
            user_id
          ),
          influencers!influencer_id(
            display_name,
            profile_image_url
          )
        `)
        .eq('id', conversationId)

      // Add access control
      if (isInfluencer) {
        conversationQuery = conversationQuery.eq('influencer_id', influencerId)
      } else {
        conversationQuery = conversationQuery.eq('brand_user_id', user.id)
      }

      const { data, error } = await conversationQuery.single()

      if (error) {
        console.error('Error fetching conversation:', error)
        throw error
      }

      if (!data) return null

      // Transform the data to match our interface
      const productProfile = Array.isArray(data.business_profiles) 
        ? data.business_profiles[0] 
        : data.business_profiles
      
      const influencer = Array.isArray(data.influencers) 
        ? data.influencers[0] 
        : data.influencers

      const transformedData = {
        ...data,
        product_profile: {
          company_name: productProfile?.company_name || 'Unknown Company',
          industry: productProfile?.industry || null,
          logo_url: null, // No logo_url column in business_profiles
          brand_user: {
            name: 'Me', // We'll need to fetch this separately if needed
            avatar_url: null    // We'll need to fetch this separately if needed
          }
        },
        influencer: {
          display_name: influencer?.display_name || 'Unknown Influencer',
          avatar_url: influencer?.profile_image_url || null,
          platform_data: null // No platform_data column in influencers table
        }
      }

      return transformedData as ConversationWithDetails
    } catch (error) {
      console.error('Error fetching conversation:', error)
      throw error
    }
  }

  async getMessages(conversationId: string, limit = 50, offset = 0): Promise<MessageWithDetails[]> {
    try {
      const { data, error } = await this.supabase
        .from('chat_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (error) throw error

      // Enrich messages with sender details
      const enrichedMessages = await Promise.all(
        data.map(async (message) => {
          let senderName = 'Unknown'
          let senderAvatar = null

          if (message.sender_type === 'brand') {
            // For brand users, we don't have a profiles table, so use default values
            senderName = 'Brand User'
            senderAvatar = null
          } else {
            // For influencer messages, get from influencers table
            const { data: influencer } = await this.supabase
              .from('influencers')
              .select('display_name, profile_image_url')
              .eq('id', message.sender_id)
              .single()

            if (influencer) {
              senderName = influencer.display_name || 'Influencer'
              senderAvatar = influencer.profile_image_url
            }
          }

          return {
            ...message,
            sender_name: senderName,
            sender_avatar: senderAvatar
          } as MessageWithDetails
        })
      )

      return enrichedMessages.reverse() // Return in chronological order
    } catch (error) {
      console.error('Error fetching messages:', error)
      throw error
    }
  }

  async sendMessage(
    conversationId: string, 
    content: string, 
    messageType: 'text' | 'file' | 'system' = 'text',
    fileData?: { url: string; fileName: string; fileSize: number }
  ): Promise<ChatMessage> {
    try {
      const requestBody: any = {
        conversation_id: conversationId,
        content,
        message_type: messageType
      }

      // Add file data if it's a file message
      if (messageType === 'file' && fileData) {
        requestBody.file_url = fileData.url
        requestBody.file_name = fileData.fileName
        requestBody.file_size = fileData.fileSize
      }

      const response = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to send message')
      }

      const { message } = await response.json()
      return message
    } catch (error) {
      console.error('Error sending message:', error)
      throw error
    }
  }

  async createConversation(productProfileId: string, influencerId: string): Promise<ChatConversation> {
    try {
      const response = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          product_profile_id: productProfileId,
          influencer_id: influencerId 
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create conversation')
      }

      const { conversation } = await response.json()
      return conversation
    } catch (error) {
      console.error('Error creating conversation:', error)
      throw error
    }
  }

  async markConversationAsRead(conversationId: string): Promise<void> {
    try {
      const response = await fetch(`/api/chat/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'mark_read' }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to mark conversation as read')
      }
    } catch (error) {
      console.error('Error marking conversation as read:', error)
      throw error
    }
  }

  async getUnreadCount(conversationId: string): Promise<number> {
    try {
      const { data: { user } } = await this.supabase.auth.getUser()
      if (!user) return 0

      // Get conversation details
      const { data: conversation } = await this.supabase
        .from('chat_conversations')
        .select('brand_user_id, influencer_id, brand_last_read_at, influencer_last_read_at')
        .eq('id', conversationId)
        .single()

      if (!conversation) return 0

      // Check if user is an influencer
      const userType = user.user_metadata?.user_type as 'brand' | 'influencer' | undefined
      const isInfluencer = userType === 'influencer'
      
      let influencerId = null
      if (isInfluencer) {
        const { data: influencerProfile } = await this.supabase
          .from('influencers')
          .select('id')
          .eq('id', user.id)
          .maybeSingle()

        if (influencerProfile) {
          influencerId = influencerProfile.id
        }
      }

      let lastReadAt: string | null

      if (user.id === conversation.brand_user_id) {
        lastReadAt = conversation.brand_last_read_at
      } else if (influencerId && influencerId === conversation.influencer_id) {
        lastReadAt = conversation.influencer_last_read_at
      } else {
        return 0
      }

      // Count messages after last read timestamp
      let query = this.supabase
        .from('chat_messages')
        .select('id', { count: 'exact' })
        .eq('conversation_id', conversationId)

      if (lastReadAt) {
        query = query.gt('created_at', lastReadAt)
      }

      const { count, error } = await query

      if (error) throw error
      return count || 0
    } catch (error) {
      console.error('Error getting unread count:', error)
      return 0
    }
  }

  // Real-time subscription helpers
  subscribeToConversations(userId: string, isInfluencer: boolean, callback: (conversations: ConversationWithDetails[]) => void, productProfileId?: string) {
    // Build the filter for the real-time subscription
    let filter = isInfluencer ? `influencer_id=eq.${userId}` : `brand_user_id=eq.${userId}`
    
    // Add product profile filter if specified
    if (productProfileId) {
      filter += `,product_profile_id=eq.${productProfileId}`
    }

    // Create unique channel name based on user and product profile
    const channelName = productProfileId 
      ? `conversations-${userId}-${productProfileId}`
      : `conversations-${userId}`

    const channel = this.supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_conversations',
          filter: filter
        },
        () => {
          // Refetch conversations when changes occur, maintaining the product profile filter
          this.getConversations(productProfileId).then(callback).catch(console.error)
        }
      )
      .subscribe()

    return channel
  }

  subscribeToMessages(conversationId: string, callback: (messages: MessageWithDetails[]) => void) {
    const channel = this.supabase
      .channel(`messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        () => {
          // Refetch messages when changes occur
          this.getMessages(conversationId).then(callback).catch(console.error)
        }
      )
      .subscribe()

    return channel
  }

  unsubscribe(channel: any) {
    this.supabase.removeChannel(channel)
  }
}

// Export singleton instance
export const chatQueries = new ChatQueries()
