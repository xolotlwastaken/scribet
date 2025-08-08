export interface Database {
  public: {
    Tables: {
      influencers: {
        Row: {
          id: string
          username: string
          display_name: string | null
          bio: string | null
          profile_embedding: number[] | null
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
          // Reddit enrichment fields (no duplication)
          reddit_account_age?: number | null
          reddit_karma?: number | null
          reddit_top_subreddits?: string[] | null
          reddit_engagement_upvotes?: number | null
          reddit_engagement_comments?: number | null
          reddit_engagement_awards?: number | null
        }
        Insert: never // Read-only table for frontend
        Update: never // Read-only table for frontend
      }
      user_outreach: {
        Row: {
          id: string
          user_id: string
          influencer_id: string
          business_profile_id: string | null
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
          business_profile_id?: string | null
          status?: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content?: string | null
          notes?: string | null
          contacted_at?: string | null
        }
        Update: {
          business_profile_id?: string | null
          status?: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content?: string | null
          notes?: string | null
          contacted_at?: string | null
        }
      }
      chat_conversations: {
        Row: {
          id: string
          product_profile_id: string
          brand_user_id: string
          influencer_id: string
          last_message_id: string | null
          last_message_at: string | null
          brand_last_read_at: string | null
          influencer_last_read_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          product_profile_id: string
          brand_user_id: string
          influencer_id: string
          last_message_id?: string | null
          last_message_at?: string | null
          brand_last_read_at?: string | null
          influencer_last_read_at?: string | null
        }
        Update: {
          last_message_id?: string | null
          last_message_at?: string | null
          brand_last_read_at?: string | null
          influencer_last_read_at?: string | null
        }
      }
      chat_messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          sender_type: 'brand' | 'influencer'
          content: string
          message_type: 'text' | 'file' | 'system'
          file_url: string | null
          file_name: string | null
          file_size: number | null
          is_edited: boolean
          edited_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          sender_type: 'brand' | 'influencer'
          content: string
          message_type?: 'text' | 'file' | 'system'
          file_url?: string | null
          file_name?: string | null
          file_size?: number | null
          is_edited?: boolean
        }
        Update: {
          content?: string
          is_edited?: boolean
          edited_at?: string | null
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
