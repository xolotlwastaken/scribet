import { Database } from './database'

export type Influencer = Database['public']['Tables']['influencers']['Row']

export interface InfluencerSearchResult extends Influencer {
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
