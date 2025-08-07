'use client'

import { useState, useRef, KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Send, Paperclip, Smile } from 'lucide-react'

interface MessageInputProps {
  onSendMessage: (content: string) => Promise<void>
  disabled?: boolean
  placeholder?: string
}

export function MessageInput({ 
  onSendMessage, 
  disabled = false, 
  placeholder = "Type a message..." 
}: MessageInputProps) {
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSend = async () => {
    const trimmedMessage = message.trim()
    if (!trimmedMessage || sending || disabled) return

    setSending(true)
    try {
      await onSendMessage(trimmedMessage)
      setMessage('')
      inputRef.current?.focus()
    } catch (error) {
      console.error('Failed to send message:', error)
      // Message stays in input on error so user can retry
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value)
  }

  return (
    <Card className="border-t border-border rounded-none">
      <div className="p-4">
        <div className="flex items-end space-x-2">
          {/* File upload button */}
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled || sending}
            className="mb-1"
          >
            <Paperclip className="w-4 h-4" />
          </Button>

          {/* Message input */}
          <div className="flex-1">
            <Input
              ref={inputRef}
              value={message}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled || sending}
              className="resize-none border-0 shadow-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>

          {/* Emoji button */}
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled || sending}
            className="mb-1"
          >
            <Smile className="w-4 h-4" />
          </Button>

          {/* Send button */}
          <Button
            onClick={handleSend}
            disabled={disabled || sending || !message.trim()}
            size="sm"
            className="mb-1"
          >
            {sending ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* Character count or typing indicator could go here */}
        <div className="flex justify-between items-center mt-2 text-xs text-muted-foreground">
          <span>
            {message.length > 0 && `${message.length} characters`}
          </span>
          <span className="text-right">
            Press Enter to send
          </span>
        </div>
      </div>
    </Card>
  )
}
