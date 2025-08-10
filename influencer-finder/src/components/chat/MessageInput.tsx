'use client'

import { useState, useRef, KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Send, Paperclip, Smile, X, Upload } from 'lucide-react'
import { uploadChatFile, validateFile, formatFileSize, type FileUploadProgress } from '@/lib/chat-file-upload'
import { Progress } from '@/components/ui/progress'

interface MessageInputProps {
  onSendMessage: (content: string, messageType?: 'text' | 'file', fileData?: { url: string; fileName: string; fileSize: number }) => Promise<void>
  disabled?: boolean
  placeholder?: string
  conversationId?: string
}

export function MessageInput({ 
  onSendMessage, 
  disabled = false, 
  placeholder = "Type a message...",
  conversationId
}: MessageInputProps) {
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<FileUploadProgress | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSend = async () => {
    if (selectedFile && conversationId) {
      // Send file
      await handleFileSend()
    } else {
      // Send text message
      const trimmedMessage = message.trim()
      if (!trimmedMessage || sending || disabled) return

      setSending(true)
      try {
        await onSendMessage(trimmedMessage, 'text')
        setMessage('')
        inputRef.current?.focus()
      } catch (error) {
        console.error('Failed to send message:', error)
      } finally {
        setSending(false)
      }
    }
  }

  const handleFileSend = async () => {
    if (!selectedFile || !conversationId || uploading) return

    setUploading(true)
    setSending(true)
    
    try {
      // Upload file
      const fileResult = await uploadChatFile(selectedFile, conversationId, setUploadProgress)
      
      // Send file message
      const fileMessage = `📎 ${selectedFile.name} (${formatFileSize(selectedFile.size)})`
      await onSendMessage(fileMessage, 'file', fileResult)
      
      // Clear file selection
      setSelectedFile(null)
      setUploadProgress(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error) {
      console.error('Failed to send file:', error)
      // You might want to show a toast notification here
    } finally {
      setUploading(false)
      setSending(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file
    const validation = validateFile(file)
    if (!validation.isValid) {
      alert(validation.error)
      return
    }

    setSelectedFile(file)
  }

  const handleFileButtonClick = () => {
    fileInputRef.current?.click()
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    setUploadProgress(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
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
        {/* File preview section */}
        {selectedFile && (
          <div className="mb-3 p-3 bg-muted rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemoveFile}
                disabled={uploading}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            {uploadProgress && uploadProgress.stage !== 'complete' && (
              <div className="mt-2">
                <Progress value={uploadProgress.progress} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1 capitalize">
                  {uploadProgress.stage}... {uploadProgress.progress}%
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex items-end space-x-2">
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            accept="image/*,.pdf,.txt,.doc,.docx,.xls,.xlsx"
            className="hidden"
            disabled={disabled || sending || uploading}
          />

          {/* File upload button */}
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled || sending || uploading}
            className="mb-1"
            onClick={handleFileButtonClick}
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
              placeholder={selectedFile ? "Add a caption (optional)" : placeholder}
              disabled={disabled || sending || uploading}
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
            disabled={disabled || sending || uploading || (!message.trim() && !selectedFile)}
            size="sm"
            className="mb-1"
          >
            {sending || uploading ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* Character count or typing indicator */}
        <div className="flex justify-between items-center mt-2 text-xs text-muted-foreground">
          <span>
            {selectedFile ? 'File ready to send' : message.length > 0 ? `${message.length} characters` : ''}
          </span>
          <span className="text-right">
            {uploading ? 'Uploading...' : 'Press Enter to send'}
          </span>
        </div>
      </div>
    </Card>
  )
}
