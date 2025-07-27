// Social media verification types
import { UserRole } from './user'

export interface VerificationRequest {
  platform: 'twitter' | 'reddit'
  username: string
}

export interface VerificationResult {
  success: boolean
  platform: 'twitter' | 'reddit'
  username: string
  profile_data?: Record<string, unknown>
  error?: string
  verification_data: {
    verified_at: string
    profile_url: string
    follower_count?: number
    account_created?: string
    verified_badge?: boolean
  }
}

export interface VerificationStatus {
  twitter?: VerificationResult
  reddit?: VerificationResult
  is_complete: boolean
}

export interface SocialProfile {
  platform: 'twitter' | 'reddit'
  username: string
  display_name: string
  bio?: string
  follower_count?: number
  verified_badge?: boolean
  profile_image_url?: string
  account_created?: string
}
