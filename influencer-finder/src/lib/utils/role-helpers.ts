// User role utility functions
import { User } from '@supabase/supabase-js'
import { UserRole, UserMetadata } from '@/types/user'

export function getUserRole(user: User | null): UserRole | null {
  if (!user?.user_metadata) return null
  return user.user_metadata.user_type || null
}

export function getUserMetadata(user: User | null): UserMetadata | null {
  if (!user?.user_metadata) return null
  
  return {
    user_type: user.user_metadata.user_type || 'brand',
    verified_accounts: user.user_metadata.verified_accounts || [],
    registration_completed: user.user_metadata.registration_completed || false,
    onboarding_complete: user.user_metadata.onboarding_complete || false,
    influencer_profile_id: user.user_metadata.influencer_profile_id,
    twitter_verification: user.user_metadata.twitter_verification,
    reddit_verification: user.user_metadata.reddit_verification,
    verification_complete: user.user_metadata.verification_complete || false
  }
}

export function isInfluencer(user: User | null): boolean {
  return getUserRole(user) === 'influencer'
}

export function isBrand(user: User | null): boolean {
  return getUserRole(user) === 'brand'
}

export function isRegistrationComplete(user: User | null): boolean {
  const metadata = getUserMetadata(user)
  return metadata?.registration_completed || false
}

export function getDefaultDashboardPath(user: User | null): string {
  const role = getUserRole(user)
  if (role === 'influencer') {
    return '/dashboard/influencer'
  }
  return '/dashboard/brand'
}

export function getRegistrationNextStep(user: User | null): string {
  console.log('getRegistrationNextStep called with user:', {
    email: user?.email,
    metadata: user?.user_metadata
  })
  
  const metadata = getUserMetadata(user)
  console.log('Parsed metadata:', metadata)
  
  if (!metadata) {
    console.log('No metadata, redirecting to register')
    return '/auth/register'
  }
  
  if (!metadata.user_type) {
    console.log('No user_type, redirecting to register')
    return '/auth/register'
  }
  
  if (metadata.user_type === 'influencer') {
    console.log('User is influencer, checking onboarding_complete:', metadata.onboarding_complete)
    // Check if onboarding is complete
    if (!metadata.onboarding_complete) {
      console.log('Onboarding not complete, redirecting to onboarding')
      return '/onboarding/influencer'
    }
    console.log('Onboarding complete, redirecting to influencer dashboard')
    return '/dashboard/influencer'
  }
  
  if (metadata.user_type === 'brand') {
    console.log('User is brand, checking onboarding_complete:', metadata.onboarding_complete)
    // Check if onboarding is complete
    if (!metadata.onboarding_complete) {
      console.log('Brand onboarding not complete, redirecting to brand onboarding')
      return '/onboarding/brand'
    }
    console.log('Brand onboarding complete, redirecting to brand dashboard')
    return '/dashboard/brand'
  }
  
  console.log('Unknown user_type, redirecting to register')
  return '/auth/register'
}

export function hasVerifiedAccount(user: User | null, platform: 'twitter' | 'reddit'): boolean {
  const metadata = getUserMetadata(user)
  if (!metadata) return false
  
  return metadata.verified_accounts.some(account => account.platform === platform)
}

export function getVerifiedAccount(user: User | null, platform: 'twitter' | 'reddit') {
  const metadata = getUserMetadata(user)
  if (!metadata) return null
  
  return metadata.verified_accounts.find(account => account.platform === platform) || null
}
