import { useState, useEffect, useRef } from 'react'
import { chatQueries, type ConversationWithDetails } from '@/lib/chat-queries'
import { useAuth } from './useAuth'
import type { UserProfile } from '@/types/user'

export function useChatConversations(influencer?: UserProfile | null, productProfileId?: string) {
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const channelRef = useRef<any>(null)

  useEffect(() => {
    if (!user) {
      setConversations([])
      setLoading(false)
      return
    }

    let isMounted = true

    const loadConversations = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await chatQueries.getConversations(productProfileId)
        if (isMounted) {
          setConversations(data)
        }
      } catch (err) {
        console.error('Error loading conversations:', err)
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to load conversations')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    // Initial load
    loadConversations()

    // Set up real-time subscription
    const setupSubscription = async () => {
      try {
        // Check user type from metadata
        const userType = user.user_metadata?.user_type as 'brand' | 'influencer' | undefined
        const isInfluencer = userType === 'influencer'
        
        let userId = user.id
        if (isInfluencer) {
          // For influencers, try to find their profile
          const { data: influencerProfile } = await chatQueries['supabase']
            .from('influencers')
            .select('id')
            .eq('id', user.id)
            .maybeSingle()

          if (influencerProfile) {
            userId = influencerProfile.id
          } else {
            // No influencer profile found, skip subscription
            return
          }
        }

        if (channelRef.current) {
          chatQueries.unsubscribe(channelRef.current)
        }

        channelRef.current = chatQueries.subscribeToConversations(
          userId,
          isInfluencer,
          (updatedConversations) => {
            if (isMounted) {
              setConversations(updatedConversations)
            }
          },
          productProfileId
        )
      } catch (err) {
        console.error('Error setting up conversation subscription:', err)
      }
    }

    setupSubscription()

    return () => {
      isMounted = false
      if (channelRef.current) {
        chatQueries.unsubscribe(channelRef.current)
        channelRef.current = null
      }
    }
  }, [user, productProfileId])

  const createConversation = async (productProfileId: string, influencerId: string) => {
    try {
      setError(null)
      const conversation = await chatQueries.createConversation(productProfileId, influencerId)
      // The real-time subscription will update the list automatically
      return conversation
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create conversation'
      setError(errorMessage)
      throw new Error(errorMessage)
    }
  }

  const markAsRead = async (conversationId: string) => {
    try {
      await chatQueries.markConversationAsRead(conversationId)
      // Update local state optimistically
      setConversations(prev => 
        prev.map(conv => 
          conv.id === conversationId 
            ? { ...conv, unread_count: 0 }
            : conv
        )
      )
    } catch (err) {
      console.error('Error marking conversation as read:', err)
      setError(err instanceof Error ? err.message : 'Failed to mark as read')
    }
  }

  return {
    conversations,
    loading,
    error,
    createConversation,
    markAsRead,
    refetch: () => {
      if (user) {
        setLoading(true)
        chatQueries.getConversations(productProfileId)
          .then(setConversations)
          .catch(err => setError(err instanceof Error ? err.message : 'Failed to refetch'))
          .finally(() => setLoading(false))
      }
    }
  }
}
