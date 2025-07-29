// Reddit scraping logic for onboarding enrichment (mock implementation)


export interface RedditScrapeResult {
  bio: string
  karma: number
  account_age: number
  top_subreddits: string[]
  top_posts: Array<{
    subreddit: string
    title: string
    url: string
    upvotes: number
    comments: number
    awards: number
  }>
  engagement_metrics: {
    upvotes: number
    comments: number
    awards: number
  }
  niche_topics: string[]
}



import type { RequestInit } from 'node-fetch';

export async function getRedditProfileData(reddit_username: string): Promise<RedditScrapeResult | null> {
  if (!reddit_username) return null;
  const fetch = (await import('node-fetch')).default;

  // Get OAuth2 token
  const auth = Buffer.from(`${process.env.REDDIT_CLIENT_ID}:${process.env.REDDIT_CLIENT_SECRET}`).toString('base64');
  const tokenRes = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': process.env.REDDIT_USER_AGENT || 'saas-app/0.1',
    },
    body: 'grant_type=client_credentials',
  } as RequestInit);
  if (!tokenRes.ok) return null;
  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;

  // Fetch user profile
  const profileRes = await fetch(`https://oauth.reddit.com/user/${reddit_username}/about`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'User-Agent': process.env.REDDIT_USER_AGENT || 'saas-app/0.1',
    },
  } as RequestInit);
  if (!profileRes.ok) return null;
  const profileJson = await profileRes.json();
  const user = profileJson.data;

  // Fetch user posts
  const postsRes = await fetch(`https://oauth.reddit.com/user/${reddit_username}/submitted?limit=10`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'User-Agent': process.env.REDDIT_USER_AGENT || 'saas-app/0.1',
    },
  } as RequestInit);
  const postsJson = postsRes.ok ? await postsRes.json() : { data: { children: [] } };
  const posts = postsJson.data.children.map((c: any) => c.data);

  // Aggregate top subreddits
  const subredditCounts: Record<string, number> = {};
  posts.forEach((p: any) => {
    subredditCounts[p.subreddit] = (subredditCounts[p.subreddit] || 0) + 1;
  });
  const top_subreddits = Object.entries(subredditCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([sub]) => sub);

  // Compose top posts
  const top_posts = posts.slice(0, 3).map((p: any) => ({
    subreddit: p.subreddit,
    title: p.title,
    url: `https://reddit.com${p.permalink}`,
    upvotes: p.ups,
    comments: p.num_comments,
    awards: p.total_awards_received,
  }));

  // Engagement metrics
  const engagement_metrics = {
    upvotes: posts.reduce((sum: number, p: any) => sum + (p.ups || 0), 0),
    comments: posts.reduce((sum: number, p: any) => sum + (p.num_comments || 0), 0),
    awards: posts.reduce((sum: number, p: any) => sum + (p.total_awards_received || 0), 0),
  };

  // Niche topics (keywords from titles)
  const allTitles = posts.map((p: any) => p.title).join(' ');
  const topicWords: string[] = allTitles.match(/\b\w{5,}\b/g) || [];
  const freq: Record<string, number> = {};
  topicWords.forEach((w: string) => { freq[w.toLowerCase()] = (freq[w.toLowerCase()] || 0) + 1; });
  const niche_topics = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w);

  // Account age in years
  const account_age = user.created_utc ? Math.floor((Date.now()/1000 - user.created_utc) / (60*60*24*365)) : 0;

  return {
    bio: user.subreddit?.public_description || '',
    karma: user.total_karma || 0,
    account_age,
    top_subreddits,
    top_posts,
    engagement_metrics,
    niche_topics,
  };
}
