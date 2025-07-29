import { Database } from './database'
import { VerifiedAccount } from './user'

// Updated Influencer type with Reddit enrichment fields
export type Influencer = Database['public']['Tables']['influencers']['Row']

export interface VerifiedInfluencerProfile {
  id: string
  user_id: string
  username: string
  display_name: string
  bio: string
  bio_embedding?: number[]
  niche: string[]
  interests: string[]
  availability_status: 'available' | 'busy' | 'unavailable'
  min_collaboration_rate?: number
  preferred_collaboration_types: string[]
  location?: string
  profile_image_url?: string
  verified_accounts: VerifiedAccount[]
  is_verified: boolean
  source: 'scraped' | 'verified' | 'merged'
  scraped_data_id?: string
  created_at: string
  updated_at: string
}

export interface UnifiedInfluencer extends Influencer {
  source: 'scraped' | 'verified' | 'merged'
  user_id?: string
  availability_status?: 'available' | 'busy' | 'unavailable'
}

export interface InfluencerSearchResult extends UnifiedInfluencer {
  similarity: number
  matchReason?: string
}

export interface SearchFormData {
  query: string
  minFollowers?: number
  maxFollowers?: number
  verified?: boolean
  topics?: string[]
}

export interface InfluencerWithOutreach extends Influencer {
  outreach?: OutreachRecord
}

export type OutreachRecord = Database['public']['Tables']['user_outreach']['Row']
export type OutreachInsert = Database['public']['Tables']['user_outreach']['Insert']
export type OutreachUpdate = Database['public']['Tables']['user_outreach']['Update']

export interface OutreachStats {
  total: number
  draft: number
  sent: number
  replied: number
  interested: number
  responseRate: number
}

// CRM-specific types extending existing outreach functionality
export interface CRMRelationship extends OutreachRecord {
  influencer: Influencer
}

export interface CRMStats {
  total: number
  not_contacted: number
  in_progress: number
  responded: number
  completed: number
}

// Map existing outreach statuses to CRM categories
export const CRM_STATUS_MAPPING = {
  'draft': 'not_contacted',
  'sent': 'in_progress', 
  'replied': 'responded',
  'interested': 'completed',
  'ignored': 'completed'
} as const

export type CRMStatusCategory = typeof CRM_STATUS_MAPPING[keyof typeof CRM_STATUS_MAPPING]
