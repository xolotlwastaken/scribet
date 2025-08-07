'use client'

import { createClient } from '@/lib/supabase/client'
import { CRMRelationship, OutreachInsert, OutreachUpdate } from '@/types/influencer'

type SupabaseClient = ReturnType<typeof createClient>

export class CRMQueries {
  private supabase: SupabaseClient

  constructor() {
    this.supabase = createClient()
  }

  // Get all CRM relationships for the current user
  async getCRMRelationships(businessProfileId?: string): Promise<CRMRelationship[]> {
    const { data: session } = await this.supabase.auth.getSession()
    if (!session.session?.user) {
      throw new Error('User not authenticated')
    }

    let query = this.supabase
      .from('user_outreach')
      .select(`
        *,
        influencer:influencers (*)
      `)
      .eq('user_id', session.session.user.id)
      .order('updated_at', { ascending: false });

    if (businessProfileId) {
      query = query.eq('business_profile_id', businessProfileId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching CRM relationships:', error)
      throw error
    }
    return data as CRMRelationship[]
  }

  // Get a specific CRM relationship
  async getCRMRelationship(influencerId: string, businessProfileId?: string): Promise<CRMRelationship | null> {
    const { data: session } = await this.supabase.auth.getSession()
    if (!session.session?.user) {
      throw new Error('User not authenticated')
    }

    let query = this.supabase
      .from('user_outreach')
      .select(`
        *,
        influencer:influencers (*)
      `)
      .eq('user_id', session.session.user.id)
      .eq('influencer_id', influencerId)

    // Filter by business profile if provided
    if (businessProfileId) {
      query = query.eq('business_profile_id', businessProfileId)
    }

    const { data, error } = await query.single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // No relationship found
      }
      console.error('Error fetching CRM relationship:', error)
      throw error
    }

    return data as CRMRelationship
  }

  // Add influencer to CRM (create relationship)
  async addToCRM(influencerId: string, initialNotes?: string, businessProfileId?: string): Promise<CRMRelationship> {
    const { data: session } = await this.supabase.auth.getSession()
    if (!session.session?.user) {
      throw new Error('User not authenticated')
    }

    // Check if relationship already exists for this specific business profile
    const existing = await this.getCRMRelationship(influencerId, businessProfileId)
    if (existing) {
      return existing
    }

    const insertData: OutreachInsert = {
      user_id: session.session.user.id,
      influencer_id: influencerId,
      business_profile_id: businessProfileId,
      status: 'draft',
      notes: initialNotes || null,
    }

    const { data, error } = await this.supabase
      .from('user_outreach')
      .insert(insertData)
      .select(`
        *,
        influencer:influencers (*)
      `)
      .single()

    if (error) {
      console.error('Error adding to CRM:', error)
      throw error
    }

    return data as CRMRelationship
  }

  // Update relationship status and notes
  async updateRelationship(
    influencerId: string, 
    updates: {
      status?: OutreachUpdate['status']
      notes?: string | null
      message_content?: string | null
      contacted_at?: string
    },
    businessProfileId?: string
  ): Promise<CRMRelationship> {
    const { data: session } = await this.supabase.auth.getSession()
    if (!session.session?.user) {
      throw new Error('User not authenticated')
    }

    const updateData: OutreachUpdate = {
      ...updates,
      ...(updates.status === 'sent' && !updates.contacted_at && { contacted_at: new Date().toISOString() })
    }

    let query = this.supabase
      .from('user_outreach')
      .update(updateData)
      .eq('user_id', session.session.user.id)
      .eq('influencer_id', influencerId)

    // Filter by business profile if provided
    if (businessProfileId) {
      query = query.eq('business_profile_id', businessProfileId)
    }

    const { data, error } = await query
      .select(`
        *,
        influencer:influencers (*)
      `)
      .single()

    if (error) {
      console.error('Error updating relationship:', error)
      throw error
    }

    return data as CRMRelationship
  }

  // Remove from CRM
  async removeFromCRM(influencerId: string): Promise<void> {
    const { data: session } = await this.supabase.auth.getSession()
    if (!session.session?.user) {
      throw new Error('User not authenticated')
    }

    const { error } = await this.supabase
      .from('user_outreach')
      .delete()
      .eq('user_id', session.session.user.id)
      .eq('influencer_id', influencerId)

    if (error) {
      console.error('Error removing from CRM:', error)
      throw error
    }
  }

  // Get CRM statistics
  async getCRMStats(): Promise<{
    total: number
    by_status: Record<string, number>
    response_rate: number
  }> {
    const relationships = await this.getCRMRelationships()
    
    const stats = {
      total: relationships.length,
      by_status: {} as Record<string, number>,
      response_rate: 0
    }

    // Count by status
    relationships.forEach(rel => {
      stats.by_status[rel.status] = (stats.by_status[rel.status] || 0) + 1
    })

    // Calculate response rate
    const sent = stats.by_status['sent'] || 0
    const replied = stats.by_status['replied'] || 0
    const interested = stats.by_status['interested'] || 0
    
    stats.response_rate = sent > 0 ? ((replied + interested) / sent) * 100 : 0

    return stats
  }
}

// Export singleton instance
export const crmQueries = new CRMQueries()
