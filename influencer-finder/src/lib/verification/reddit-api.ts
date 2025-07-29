// Reddit API integration for profile verification
import type { SocialProfile } from '@/types/verification'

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

export interface RedditVerificationResult {
  success: boolean;
  platform: 'reddit';
  username: string;
  profile_data?: RedditUserData;
  verification_data: Record<string, unknown>;
  error?: string;
}

export async function verifyRedditProfile(username: string): Promise<RedditVerificationResult> {
  try {
    // Remove u/ prefix if present
    const cleanUsername = username.replace(/^u\//, '')
    
    // Validate username format
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(cleanUsername)) {
      throw new Error('Invalid Reddit username format')
    }

    // Real Reddit API call (OAuth2 client credentials)
    const fetch = (await import('node-fetch')).default;
    const auth = Buffer.from(`${process.env.REDDIT_CLIENT_ID}:${process.env.REDDIT_CLIENT_SECRET}`).toString('base64');
    const tokenRes = await fetch('https://www.reddit.com/api/v1/access_token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': process.env.REDDIT_USER_AGENT || 'saas-app/0.1',
      },
      body: 'grant_type=client_credentials',
    });
    if (!tokenRes.ok) throw new Error('Failed to get Reddit access token');
    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // Fetch user profile
    const profileRes = await fetch(`https://oauth.reddit.com/user/${cleanUsername}/about`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'User-Agent': process.env.REDDIT_USER_AGENT || 'saas-app/0.1',
      },
    });
    if (!profileRes.ok) throw new Error('Reddit user not found');
    const profileJson = await profileRes.json();
    const user = profileJson.data;

    const verificationData = {
      verified_at: new Date().toISOString(),
      profile_url: `https://reddit.com/u/${cleanUsername}`,
      follower_count: user.subreddit?.subscribers,
      account_created: user.created_utc ? new Date(user.created_utc * 1000).toISOString() : undefined,
      verified_badge: user.verified,
    };

    const realUserData: RedditUserData = {
      id: user.id,
      name: user.name,
      subreddit: {
        display_name: user.subreddit?.display_name || user.name,
        public_description: user.subreddit?.public_description,
        subscribers: user.subreddit?.subscribers,
      },
      total_karma: user.total_karma,
      link_karma: user.link_karma,
      comment_karma: user.comment_karma,
      created_utc: user.created_utc,
      verified: user.verified,
      has_verified_email: user.has_verified_email,
      icon_img: user.icon_img,
    };

    return {
      success: true,
      platform: 'reddit',
      username: cleanUsername,
      profile_data: realUserData,
      verification_data: verificationData,
    };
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
    };
  }
}

export async function getRedditProfile(username: string): Promise<SocialProfile | null> {
  try {
    const verificationResult = await verifyRedditProfile(username);
    if (!verificationResult.success || !verificationResult.profile_data) {
      return null;
    }
    const data = verificationResult.profile_data;
    return {
      platform: 'reddit',
      username: data.name,
      display_name: data.subreddit?.display_name || data.name,
      bio: data.subreddit?.public_description,
      follower_count: data.subreddit?.subscribers,
      verified_badge: data.verified,
      profile_image_url: data.icon_img,
      account_created: data.created_utc ? new Date(data.created_utc * 1000).toISOString() : undefined,
    };
  } catch (error) {
    console.error('Error getting Reddit profile:', error);
    return null;
  }
}
