// Reddit API integration for profile verification
import { VerificationResult, SocialProfile } from '@/types/verification'

export interface RedditUserData {
  id: string
  name: string
  subreddit?: {
    display_name: string
    public_description?: string
    subscribers?: number
  }
  total_karma?: number
  link_karma?: number
  comment_karma?: number
  created_utc?: number
  verified?: boolean
  has_verified_email?: boolean
  icon_img?: string
}

export async function verifyRedditProfile(username: string): Promise<VerificationResult> {
  try {
    // Remove u/ prefix if present
    const cleanUsername = username.replace(/^u\//, '')
    
    // Validate username format
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(cleanUsername)) {
      throw new Error('Invalid Reddit username format')
    }

    // Mock API call delay
    await new Promise(resolve => setTimeout(resolve, 1200))

    // Mock data - in real implementation, use Reddit API or PRAW
    const mockUserData: RedditUserData = {
      id: `reddit_${cleanUsername}`,
      name: cleanUsername,
      subreddit: {
        display_name: `u_${cleanUsername}`,
        public_description: 'This is a mock Reddit profile for verification testing',
        subscribers: Math.floor(Math.random() * 1000) + 10
      },
      total_karma: Math.floor(Math.random() * 50000) + 100,
      link_karma: Math.floor(Math.random() * 20000) + 50,
      comment_karma: Math.floor(Math.random() * 30000) + 50,
      created_utc: Date.now() / 1000 - Math.random() * 365 * 24 * 60 * 60,
      verified: Math.random() > 0.8,
      has_verified_email: Math.random() > 0.3,
      icon_img: `https://api.dicebear.com/7.x/identicon/svg?seed=${cleanUsername}`
    }

    const verificationData = {
      verified_at: new Date().toISOString(),
      profile_url: `https://reddit.com/u/${cleanUsername}`,
      follower_count: mockUserData.subreddit?.subscribers,
      account_created: mockUserData.created_utc ? new Date(mockUserData.created_utc * 1000).toISOString() : undefined,
      verified_badge: mockUserData.verified
    }

    return {
      success: true,
      platform: 'reddit',
      username: cleanUsername,
      profile_data: mockUserData,
      verification_data: verificationData
    }
  } catch (error) {
    console.error('Reddit verification error:', error)
    return {
      success: false,
      platform: 'reddit',
      username,
      error: error instanceof Error ? error.message : 'Failed to verify Reddit profile',
      verification_data: {
        verified_at: new Date().toISOString(),
        profile_url: `https://reddit.com/u/${username}`
      }
    }
  }
}

export async function getRedditProfile(username: string): Promise<SocialProfile | null> {
  try {
    const verificationResult = await verifyRedditProfile(username)
    
    if (!verificationResult.success || !verificationResult.profile_data) {
      return null
    }

    const data = verificationResult.profile_data as RedditUserData

    return {
      platform: 'reddit',
      username: data.name,
      display_name: data.subreddit?.display_name || data.name,
      bio: data.subreddit?.public_description,
      follower_count: data.subreddit?.subscribers,
      verified_badge: data.verified,
      profile_image_url: data.icon_img,
      account_created: data.created_utc ? new Date(data.created_utc * 1000).toISOString() : undefined
    }
  } catch (error) {
    console.error('Error getting Reddit profile:', error)
    return null
  }
}
