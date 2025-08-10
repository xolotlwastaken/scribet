import { useState, useEffect, useRef } from 'react'
import { chatQueries, type MessageWithDetails } from '@/lib/chat-queries'

export function useChatMessages(conversationId: string | null) {
  const [messages, setMessages] = useState<MessageWithDetails[]>([])
  const [loading, setLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const channelRef = useRef<any>(null)
  const offsetRef = useRef(0)

  useEffect(() => {
    if (!conversationId) {
      setMessages([])
      setLoading(false)
      setHasMore(true)
      offsetRef.current = 0
      return
    }

    let isMounted = true

    const loadMessages = async (offset = 0, append = false) => {
      try {
        if (!append) {
          setLoading(true)
          setError(null)
        } else {
          setIsLoadingMore(true)
        }
        
        const data = await chatQueries.getMessages(conversationId, 50, offset)
        
        if (isMounted) {
          if (append) {
            setMessages(prev => [...data, ...prev])
          } else {
            setMessages(data)
          }
          
          setHasMore(data.length === 50)
          offsetRef.current = offset + data.length
        }
      } catch (err) {
        console.error('Error loading messages:', err)
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to load messages')
        }
      } finally {
        if (isMounted) {
          if (!append) {
            setLoading(false)
          } else {
            setIsLoadingMore(false)
          }
        }
      }
    }

    // Initial load
    offsetRef.current = 0
    loadMessages(0, false)

    // Set up real-time subscription
    if (channelRef.current) {
      chatQueries.unsubscribe(channelRef.current)
    }

    channelRef.current = chatQueries.subscribeToMessages(
      conversationId,
      (updatedMessages) => {
        if (isMounted) {
          setMessages(updatedMessages)
        }
      }
    )

    return () => {
      isMounted = false
      if (channelRef.current) {
        chatQueries.unsubscribe(channelRef.current)
        channelRef.current = null
      }
    }
  }, [conversationId])

  const sendMessage = async (content: string, messageType: 'text' | 'file' | 'system' = 'text', fileData?: { url: string; fileName: string; fileSize: number }) => {
    if (!conversationId) {
      throw new Error('No conversation selected')
    }

    try {
      setError(null)
      const message = await chatQueries.sendMessage(conversationId, content, messageType, fileData)
      // The real-time subscription will update the list automatically
      return message
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message'
      setError(errorMessage)
      throw new Error(errorMessage)
    }
  }

  const loadMoreMessages = async () => {
    if (!conversationId || !hasMore || loading || isLoadingMore) return

    setIsLoadingMore(true)
    try {
      const data = await chatQueries.getMessages(conversationId, 50, offsetRef.current)
      setMessages(prev => [...data, ...prev])
      setHasMore(data.length === 50)
      offsetRef.current += data.length
    } catch (err) {
      console.error('Error loading more messages:', err)
      setError(err instanceof Error ? err.message : 'Failed to load more messages')
    } finally {
      setIsLoadingMore(false)
    }
  }

  return {
    messages,
    loading,
    isLoadingMore,
    error,
    hasMore,
    sendMessage,
    loadMoreMessages,
    refetch: () => {
      if (conversationId) {
        offsetRef.current = 0
        setLoading(true)
        chatQueries.getMessages(conversationId)
          .then(setMessages)
          .catch(err => setError(err instanceof Error ? err.message : 'Failed to refetch'))
          .finally(() => setLoading(false))
      }
    }
  }
}
