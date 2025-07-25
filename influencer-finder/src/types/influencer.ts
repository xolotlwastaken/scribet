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
