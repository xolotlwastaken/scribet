// X/Twitter API integration for profile verification
import { VerificationResult, SocialProfile } from '@/types/verification'

export interface TwitterUserData {
  id: string
  username: string
  name: string
  description?: string
  public_metrics?: {
    followers_count: number
    following_count: number
    tweet_count: number
  }
  verified?: boolean
  profile_image_url?: string
  created_at?: string
}

export async function verifyTwitterProfile(username: string): Promise<VerificationResult> {
  try {
    // In a real implementation, this would use Twitter API v2
    // For now, we'll create a mock implementation that simulates the API call
    
    // Remove @ symbol if present
    const cleanUsername = username.replace('@', '')
    
    // Validate username format
    if (!/^[a-zA-Z0-9_]{1,15}$/.test(cleanUsername)) {
      throw new Error('Invalid Twitter username format')
    }

    // Mock API call delay
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Mock data - in real implementation, call Twitter API
    const mockUserData: TwitterUserData = {
      id: `twitter_${cleanUsername}`,
      username: cleanUsername,
      name: `${cleanUsername} (Verified)`,
      description: 'This is a mock Twitter profile for verification testing',
      public_metrics: {
        followers_count: Math.floor(Math.random() * 10000) + 100,
        following_count: Math.floor(Math.random() * 1000) + 50,
        tweet_count: Math.floor(Math.random() * 5000) + 100
      },
      verified: Math.random() > 0.7,
      profile_image_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanUsername}`,
      created_at: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString()
    }

    const verificationData = {
      verified_at: new Date().toISOString(),
      profile_url: `https://twitter.com/${cleanUsername}`,
      follower_count: mockUserData.public_metrics?.followers_count,
      account_created: mockUserData.created_at,
      verified_badge: mockUserData.verified
    }

    return {
      success: true,
      platform: 'twitter',
      username: cleanUsername,
      profile_data: mockUserData as unknown as Record<string, unknown>,
      verification_data: verificationData
    }
  } catch (error) {
    console.error('Twitter verification error:', error)
    return {
      success: false,
      platform: 'twitter',
      username,
      error: error instanceof Error ? error.message : 'Failed to verify Twitter profile',
      verification_data: {
        verified_at: new Date().toISOString(),
        profile_url: `https://twitter.com/${username}`
      }
    }
  }
}

export async function getTwitterProfile(username: string): Promise<SocialProfile | null> {
  try {
    const verificationResult = await verifyTwitterProfile(username)
    
    if (!verificationResult.success || !verificationResult.profile_data) {
      return null
    }

    const data = verificationResult.profile_data as unknown as TwitterUserData

    return {
      platform: 'twitter',
      username: data.username,
      display_name: data.name,
      bio: data.description,
      follower_count: data.public_metrics?.followers_count,
      verified_badge: data.verified,
      profile_image_url: data.profile_image_url,
      account_created: data.created_at
    }
  } catch (error) {
    console.error('Error getting Twitter profile:', error)
    return null
  }
}
