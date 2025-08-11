import { NextRequest, NextResponse } from 'next/server';
import { createBrowserClient } from '@supabase/ssr';
import { getRedditProfileData } from '@/lib/reddit/scrape';
import { getRedditProfile } from '@/lib/verification/reddit-api';
import { generateEmbedding } from '@/lib/gemini/client';
import type { Influencer } from '@/types/influencer';

// POST /api/reddit-scrape
export async function POST(req: NextRequest) {
  try {
    const { reddit_username, user_id } = await req.json();
    console.log(`[reddit-scrape] Called for user_id=${user_id}, reddit_username=${reddit_username}`);
    if (!reddit_username || !user_id) {
      return NextResponse.json({ error: 'Missing reddit_username or user_id' }, { status: 400 });
    }

    // 1. Scrape Reddit profile/activity (enrichment)
    const profileData = await getRedditProfileData(reddit_username);
    if (!profileData) {
      return NextResponse.json({ error: 'Reddit user not found or API error' }, { status: 404 });
    }

    // 2. Get verified Reddit profile (for display_name, follower_count, etc.)
    const verifiedProfile = await getRedditProfile(reddit_username);

    // 3. Generate a rich vector embedding from bio, top subreddits, niche topics, and top post titles
    // Include key stats for richer recommendations
    const stats = [
      `Karma: ${profileData.karma}`,
      verifiedProfile?.follower_count ? `Followers: ${verifiedProfile.follower_count}` : null,
      profileData.engagement_metrics ? `Upvotes: ${profileData.engagement_metrics.upvotes}, Comments: ${profileData.engagement_metrics.comments}, Awards: ${profileData.engagement_metrics.awards}` : null
    ].filter(Boolean).join(' | ');
    const embeddingInput = [
      profileData.bio,
      profileData.top_subreddits?.join(' '),
      profileData.niche_topics?.join(' '),
      profileData.top_posts?.map((p: { title: string }) => p.title).join(' '),
      stats
    ].filter(Boolean).join(' | ');
    const embedding = await generateEmbedding(embeddingInput);

    // 4. Compose influencer profile (full, for upsert)
    const now = new Date().toISOString();
    const influencerProfile: Partial<Influencer> = {
      id: user_id, // must be a valid UUID
      username: reddit_username,
      display_name: verifiedProfile?.display_name || reddit_username,
      bio: profileData.bio,
      profile_embedding: embedding,
      follower_count: verifiedProfile?.follower_count ?? null,
      verified: verifiedProfile?.verified_badge ?? false,
      profile_image_url: verifiedProfile?.profile_image_url ?? null,
      topics: profileData.niche_topics,
      engagement_metrics: profileData.engagement_metrics,
      last_scraped_at: now,
      created_at: now,
      updated_at: now,
      // New Reddit enrichment fields (no duplication)
      reddit_account_age: profileData.account_age,
      reddit_karma: profileData.karma,
      reddit_top_subreddits: profileData.top_subreddits,
      reddit_engagement_upvotes: profileData.engagement_metrics.upvotes,
      reddit_engagement_comments: profileData.engagement_metrics.comments,
      reddit_engagement_awards: profileData.engagement_metrics.awards,
    };

    // 4. Store in Supabase
    // Use service role key for backend upsert to bypass RLS
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const { error } = await supabase
      .from('influencers')
      .upsert([influencerProfile], { onConflict: 'id' });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Insert top posts into influencer_reddit_posts (delete old first)
    if (profileData.top_posts && profileData.top_posts.length > 0) {
      // Remove old posts for this influencer
      await supabase.from('influencer_reddit_posts').delete().eq('influencer_id', user_id);
      // Insert new top posts
      const postsToInsert = profileData.top_posts.map((p: { subreddit: string; title: string; url: string; upvotes: number; comments: number; awards: number }) => ({
        influencer_id: user_id,
        subreddit: p.subreddit,
        title: p.title,
        url: p.url,
        upvotes: p.upvotes,
        comments: p.comments,
        awards: p.awards,
      }));
      if (postsToInsert.length > 0) {
        await supabase.from('influencer_reddit_posts').insert(postsToInsert);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
