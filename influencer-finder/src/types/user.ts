// User role and metadata types
import { VerificationResult } from './verification'

export type UserRole = 'brand' | 'influencer'

export interface UserMetadata {
  user_type: UserRole
  verified_accounts: VerifiedAccount[]
  registration_completed: boolean
  onboarding_complete?: boolean
  influencer_profile_id?: string
  twitter_verification?: VerificationResult
  reddit_verification?: VerificationResult
  verification_complete?: boolean
}

export interface VerifiedAccount {
  platform: 'twitter' | 'reddit'
  username: string
  profile_url: string
  verified_at: string
  verification_data: Record<string, unknown>
}

export interface UserProfile {
  id: string
  email: string
  user_metadata: UserMetadata
  created_at: string
  updated_at: string
}
