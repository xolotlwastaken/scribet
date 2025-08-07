import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'

type ChatConversation = Database['public']['Tables']['chat_conversations']['Row']
type ChatMessage = Database['public']['Tables']['chat_messages']['Row']

export interface ConversationWithDetails extends ChatConversation {
  outreach: {
    message_content: string | null
    business_profile?: {
      company_name: string
      logo_url: string | null
      brand_user: {
        name: string | null
        avatar_url: string | null
      }
    }
    influencer?: {
      display_name: string
      avatar_url: string | null
      platform_data: any
    }
  }
  unread_count?: number
}

export interface MessageWithDetails extends ChatMessage {
  sender_name?: string
  sender_avatar?: string
}

export class ChatQueries {
  private supabase = createClient()

  async getConversations(brandProfileId?: string): Promise<ConversationWithDetails[]> {
    try {
      console.log('Getting conversations...')
      const { data: { user } } = await this.supabase.auth.getUser()
      if (!user) {
        console.log('No user found')
        throw new Error('Not authenticated')
      }
      console.log('User found:', user.id)

      // Check user type from metadata instead of querying influencers table
      const userType = user.user_metadata?.user_type as 'brand' | 'influencer' | undefined
      const isInfluencer = userType === 'influencer'
      
      console.log('User type:', userType, 'Is influencer:', isInfluencer)

      // For influencers, we need to find their influencer profile
      let influencerId = null
      if (isInfluencer) {
        const { data: influencerProfile, error: influencerError } = await this.supabase
          .from('influencers')
          .select('id')
          .eq('id', user.id)
          .maybeSingle()

        if (influencerError) {
          console.error('Error finding influencer profile:', influencerError)
        }
        
        if (influencerProfile) {
          influencerId = influencerProfile.id
          console.log('Found influencer profile:', influencerId)
        } else {
          console.log('No influencer profile found for user')
          return [] // No conversations if no influencer profile exists
        }
      }

      // Start with a simple query first
      let conversationsQuery = this.supabase
        .from('chat_conversations')
        .select('*')
        .eq(isInfluencer ? 'influencer_id' : 'brand_user_id', isInfluencer ? influencerId : user.id)

      // If brandProfileId is provided, filter by business_profile_id in the outreach
      if (brandProfileId && !isInfluencer) {
        // For brands, we need to filter by business_profile_id through the outreach relationship
        const { data: outreachIds, error: outreachError } = await this.supabase
          .from('user_outreach')
          .select('id')
          .eq('business_profile_id', brandProfileId)

        if (outreachError) {
          console.error('Error fetching outreach for brand profile:', outreachError)
          throw outreachError
        }

        if (outreachIds && outreachIds.length > 0) {
          conversationsQuery = conversationsQuery.in('outreach_id', outreachIds.map(o => o.id))
        } else {
          // No outreach for this brand profile, return empty
          return []
        }
      }

      const { data: conversations, error: conversationsError } = await conversationsQuery

      if (conversationsError) {
        console.error('Error fetching conversations:', conversationsError)
        throw conversationsError
      }

      console.log('Basic conversations found:', conversations?.length || 0)

      if (!conversations || conversations.length === 0) {
        return []
      }

      // Now get the outreach details separately
      const conversationIds = conversations.map(c => c.outreach_id)
      const { data: outreachData, error: outreachError } = await this.supabase
        .from('user_outreach')
        .select(`
          id,
          message_content,
          business_profiles(
            company_name,
            logo_url
          ),
          influencers(
            display_name,
            avatar_url,
            platform_data
          )
        `)
        .in('id', conversationIds)

      if (outreachError) {
        console.error('Error fetching outreach data:', outreachError)
        // Return conversations without detailed outreach data
        return conversations.map(conv => ({
          ...conv,
          outreach: {
            message_content: null
          }
        })) as ConversationWithDetails[]
      }

      console.log('Outreach data found:', outreachData?.length || 0)

      // Combine the data
      const result = conversations.map(conv => {
        const outreach = outreachData?.find(o => o.id === conv.outreach_id)
        const businessProfile = Array.isArray(outreach?.business_profiles) 
          ? outreach.business_profiles[0] 
          : outreach?.business_profiles
        const influencer = Array.isArray(outreach?.influencers) 
          ? outreach.influencers[0] 
          : outreach?.influencers
          
        return {
          ...conv,
          outreach: {
            message_content: outreach?.message_content || null,
            business_profile: businessProfile ? {
              company_name: businessProfile.company_name,
              logo_url: businessProfile.logo_url,
              brand_user: {
                name: 'Brand User',
                avatar_url: null
              }
            } : undefined,
            influencer: influencer ? {
              display_name: influencer.display_name,
              avatar_url: influencer.avatar_url,
              platform_data: influencer.platform_data
            } : undefined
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
          user_outreach!inner(
            message_content,
            business_profiles(
              company_name,
              logo_url
            ),
            influencers(
              display_name,
              avatar_url,
              platform_data
            )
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
      const transformedData = {
        ...data,
        outreach: {
          message_content: data.user_outreach?.message_content || null,
          business_profile: data.user_outreach?.business_profiles ? {
            company_name: data.user_outreach.business_profiles.company_name,
            logo_url: data.user_outreach.business_profiles.logo_url,
            brand_user: {
              name: 'Brand User',
              avatar_url: null
            }
          } : undefined,
          influencer: data.user_outreach?.influencers ? {
            display_name: data.user_outreach.influencers.display_name,
            avatar_url: data.user_outreach.influencers.avatar_url,
            platform_data: data.user_outreach.influencers.platform_data
          } : undefined
        }
      }

      return transformedData as unknown as ConversationWithDetails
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
            const { data: profile } = await this.supabase
              .from('profiles')
              .select('name, avatar_url')
              .eq('id', message.sender_id)
              .single()

            if (profile) {
              senderName = profile.name || 'Brand User'
              senderAvatar = profile.avatar_url
            }
          } else {
            // For influencer messages, get from influencers table
            const { data: influencer } = await this.supabase
              .from('influencers')
              .select('display_name, avatar_url')
              .eq('id', message.sender_id)
              .single()

            if (influencer) {
              senderName = influencer.display_name || 'Influencer'
              senderAvatar = influencer.avatar_url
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
    messageType: 'text' | 'file' | 'system' = 'text'
  ): Promise<ChatMessage> {
    try {
      const response = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversation_id: conversationId,
          content,
          message_type: messageType
        }),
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

  async createConversation(outreachId: string): Promise<ChatConversation> {
    try {
      const response = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ outreach_id: outreachId }),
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
  subscribeToConversations(userId: string, isInfluencer: boolean, callback: (conversations: ConversationWithDetails[]) => void) {
    const channel = this.supabase
      .channel('conversations')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_conversations',
          filter: isInfluencer ? `influencer_id=eq.${userId}` : `brand_user_id=eq.${userId}`
        },
        () => {
          // Refetch conversations when changes occur
          this.getConversations().then(callback).catch(console.error)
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
