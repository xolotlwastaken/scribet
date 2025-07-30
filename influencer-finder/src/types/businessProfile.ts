// Business profile types for multi-profile onboarding/management

export interface BusinessProfile {
  id: string;
  user_id: string;
  company_name: string;
  company_description: string;
  industry: string;
  website: string;
  target_audience: string;
  collaboration_budget: string;
  preferred_niches: string[];
  created_at: string;
  updated_at: string;
  archived?: boolean;
}

export interface BusinessProfileInsert {
  company_name: string;
  company_description: string;
  industry: string;
  website: string;
  target_audience: string;
  collaboration_budget: string;
  preferred_niches: string[];
}

export interface BusinessProfileUpdate {
  company_name?: string;
  company_description?: string;
  industry?: string;
  website?: string;
  target_audience?: string;
  collaboration_budget?: string;
  preferred_niches?: string[];
  archived?: boolean;
}

// Influencer match type (profile-scoped)
export interface InfluencerMatch {
  influencer_id: string;
  business_profile_id: string;
  similarity: number;
  matched_at: string;
}
