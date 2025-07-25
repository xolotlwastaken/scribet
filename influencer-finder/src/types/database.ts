export interface Database {
  public: {
    Tables: {
      influencers: {
        Row: {
          id: string
          username: string
          display_name: string | null
          bio: string | null
          bio_embedding: number[] | null
          follower_count: number | null
          following_count: number | null
          tweet_count: number | null
          verified: boolean
          location: string | null
          profile_image_url: string | null
          banner_image_url: string | null
          topics: string[] | null
          engagement_metrics: Json | null
          last_scraped_at: string
          created_at: string
          updated_at: string
        }
        Insert: never // Read-only table for frontend
        Update: never // Read-only table for frontend
      }
      user_outreach: {
        Row: {
          id: string
          user_id: string
          influencer_id: string
          status: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content: string | null
          notes: string | null
          contacted_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          influencer_id: string
          status?: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content?: string | null
          notes?: string | null
          contacted_at?: string | null
        }
        Update: {
          status?: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content?: string | null
          notes?: string | null
          contacted_at?: string | null
        }
      }
    }
    Functions: {
      match_influencers: {
        Args: {
          query_embedding: number[]
          match_threshold?: number
          match_count?: number
        }
        Returns: {
          id: string
          username: string
          display_name: string | null
          bio: string | null
          follower_count: number | null
          verified: boolean
          topics: string[] | null
          similarity: number
        }[]
      }
    }
  }
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]
