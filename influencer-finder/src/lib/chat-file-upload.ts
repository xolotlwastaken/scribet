import { createClient } from '@/lib/supabase/client'

const supabase = createClient()

export interface FileUploadResult {
  url: string
  fileName: string
  fileSize: number
}

export interface FileUploadProgress {
  progress: number
  stage: 'uploading' | 'processing' | 'complete' | 'error'
}

// Allowed file types and their MIME types
export const ALLOWED_FILE_TYPES = {
  // Images
  'image/jpeg': { extension: 'jpg', maxSize: 10 * 1024 * 1024 }, // 10MB
  'image/png': { extension: 'png', maxSize: 10 * 1024 * 1024 },
  'image/gif': { extension: 'gif', maxSize: 10 * 1024 * 1024 },
  'image/webp': { extension: 'webp', maxSize: 10 * 1024 * 1024 },
  // Documents
  'application/pdf': { extension: 'pdf', maxSize: 25 * 1024 * 1024 }, // 25MB
  'text/plain': { extension: 'txt', maxSize: 5 * 1024 * 1024 }, // 5MB
  'application/msword': { extension: 'doc', maxSize: 25 * 1024 * 1024 },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { extension: 'docx', maxSize: 25 * 1024 * 1024 },
  'application/vnd.ms-excel': { extension: 'xls', maxSize: 25 * 1024 * 1024 },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { extension: 'xlsx', maxSize: 25 * 1024 * 1024 },
}

export function validateFile(file: File): { isValid: boolean; error?: string } {
  // Check file type
  if (!ALLOWED_FILE_TYPES[file.type as keyof typeof ALLOWED_FILE_TYPES]) {
    return {
      isValid: false,
      error: `File type ${file.type} is not supported. Supported types: images (JPEG, PNG, GIF, WebP), PDF, text files, and Office documents.`
    }
  }

  // Check file size
  const maxSize = ALLOWED_FILE_TYPES[file.type as keyof typeof ALLOWED_FILE_TYPES].maxSize
  if (file.size > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024))
    return {
      isValid: false,
      error: `File size exceeds ${maxSizeMB}MB limit. Current size: ${Math.round(file.size / (1024 * 1024) * 100) / 100}MB`
    }
  }

  return { isValid: true }
}

export async function uploadChatFile(
  file: File,
  conversationId: string,
  onProgress?: (progress: FileUploadProgress) => void
): Promise<FileUploadResult> {
  try {
    // Validate file
    const validation = validateFile(file)
    if (!validation.isValid) {
      throw new Error(validation.error)
    }

    onProgress?.({ progress: 0, stage: 'uploading' })

    // Generate unique filename
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const extension = ALLOWED_FILE_TYPES[file.type as keyof typeof ALLOWED_FILE_TYPES]?.extension || 'bin'
    const fileName = `${timestamp}_${randomString}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const filePath = `${conversationId}/${fileName}`

    onProgress?.({ progress: 25, stage: 'uploading' })

    // Upload to Supabase storage
    const { data, error } = await supabase.storage
      .from('chat-files')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) {
      console.error('Upload error:', error)
      throw new Error(`Failed to upload file: ${error.message}`)
    }

    onProgress?.({ progress: 75, stage: 'processing' })

    // Store just the file path (not including bucket name)
    // The actual path uploaded to Supabase is: conversationId/filename
    console.log('Uploaded file path:', filePath) // Debug log

    onProgress?.({ progress: 100, stage: 'complete' })

    return {
      url: filePath, // Store just the file path without bucket name
      fileName: file.name,
      fileSize: file.size
    }
  } catch (error) {
    onProgress?.({ progress: 0, stage: 'error' })
    throw error
  }
}

export function getFileIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return '🖼️'
  if (mimeType === 'application/pdf') return '📄'
  if (mimeType.includes('word') || mimeType.includes('document')) return '📝'
  if (mimeType.includes('excel') || mimeType.includes('sheet')) return '📊'
  if (mimeType === 'text/plain') return '📝'
  return '📎'
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Generate a fresh signed URL for viewing a file
export async function getFileDownloadUrl(storedPath: string): Promise<string> {
  try {
    console.log('Getting download URL for path:', storedPath) // Debug log
    
    // The stored path should be in format: "conversationId/filename"
    // If it includes "chat-files/" prefix, remove it
    let filePath = storedPath
    
    if (storedPath.startsWith('chat-files/')) {
      filePath = storedPath.replace('chat-files/', '')
    } else if (storedPath.includes('/chat-files/')) {
      // Handle full URLs that might have been stored previously
      const pathParts = storedPath.split('/chat-files/')
      filePath = pathParts[1] || ''
    }
    
    if (!filePath) {
      throw new Error('Could not extract file path from: ' + storedPath)
    }
    
    console.log('Extracted file path:', filePath) // Debug log
    
    // First, let's check if the file exists by trying to get its metadata
    console.log('Checking if file exists...') // Debug log
    const { data: fileInfo, error: fileError } = await supabase.storage
      .from('chat-files')
      .list(filePath.split('/')[0]) // List files in the conversation folder
    
    console.log('Files in conversation folder:', fileInfo) // Debug log
    if (fileError) {
      console.error('Error listing files:', fileError)
    }
    
    // Generate a fresh signed URL
    console.log('Creating signed URL for bucket: chat-files, path:', filePath) // Debug log
    const { data, error } = await supabase.storage
      .from('chat-files')
      .createSignedUrl(filePath, 3600) // 1 hour expiry
    
    console.log('Supabase response - data:', data, 'error:', error) // Debug log
    
    if (error) {
      console.error('Error generating signed URL:', error)
      throw new Error(`Failed to generate download URL: ${error.message}`)
    }
    
    if (!data?.signedUrl) {
      console.error('No signed URL returned. Data received:', data)
      throw new Error('No signed URL returned from Supabase')
    }
    
    console.log('Generated signed URL successfully') // Debug log
    return data.signedUrl
  } catch (error) {
    console.error('Error in getFileDownloadUrl:', error)
    throw error
  }
}

// Debug function to list files in a conversation folder
export async function listConversationFiles(conversationId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase.storage
      .from('chat-files')
      .list(conversationId)
    
    if (error) {
      console.error('Error listing files:', error)
      return []
    }
    
    return data?.map(file => `${conversationId}/${file.name}`) || []
  } catch (error) {
    console.error('Error in listConversationFiles:', error)
    return []
  }
}
