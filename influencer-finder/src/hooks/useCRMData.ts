'use client'

import { useState, useEffect, useCallback } from 'react'
import { CRMRelationship } from '@/types/influencer'
import { crmQueries } from '@/lib/supabase/crm-queries'

export function useCRMData(businessProfileId?: string) {
  const [relationships, setRelationships] = useState<CRMRelationship[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch all relationships
  const fetchRelationships = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const data = await crmQueries.getCRMRelationships(businessProfileId)
      setRelationships(data)
    } catch (err) {
      console.error('Failed to fetch CRM relationships:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch relationships')
    } finally {
      setIsLoading(false)
    }
  }, [businessProfileId])

  // Add influencer to CRM with optimistic update
  const addToCRM = useCallback(async (influencerId: string, influencerData: CRMRelationship['influencer'], initialNotes?: string) => {
    try {
      // Optimistic update
      const optimisticRelationship: CRMRelationship = {
        id: `temp-${Date.now()}`,
        user_id: 'current-user',
        influencer_id: influencerId,
        status: 'draft',
        message_content: null,
        notes: initialNotes || null,
        contacted_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        influencer: influencerData
      }

      setRelationships(prev => [optimisticRelationship, ...prev])

      // Make actual API call
      const newRelationship = await crmQueries.addToCRM(influencerId, initialNotes, businessProfileId)
      
      // Replace optimistic update with real data
      setRelationships(prev => 
        prev.map(rel => rel.id.startsWith('temp-') && rel.influencer_id === influencerId 
          ? newRelationship 
          : rel
        )
      )

      return newRelationship
    } catch (err) {
      // Revert optimistic update on error
      setRelationships(prev => prev.filter(rel => !(rel.id.startsWith('temp-') && rel.influencer_id === influencerId)))
      console.error('Failed to add to CRM:', err)
      throw err
    }
  }, [])

  // Update relationship with optimistic update
  const updateRelationship = useCallback(async (
    influencerId: string, 
    updates: {
      status?: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
      notes?: string | null
      message_content?: string | null
      contacted_at?: string
    }
  ) => {
    try {
      // Optimistic update
      setRelationships(prev => 
        prev.map(rel => 
          rel.influencer_id === influencerId 
            ? { ...rel, ...updates, updated_at: new Date().toISOString() }
            : rel
        )
      )

      // Make actual API call
      const updatedRelationship = await crmQueries.updateRelationship(influencerId, updates, businessProfileId)
      
      // Replace with real data
      setRelationships(prev => 
        prev.map(rel => 
          rel.influencer_id === influencerId ? updatedRelationship : rel
        )
      )

      return updatedRelationship
    } catch (err) {
      // Revert optimistic update and refetch
      await fetchRelationships()
      console.error('Failed to update relationship:', err)
      throw err
    }
  }, [fetchRelationships])

  // Remove from CRM
  const removeFromCRM = useCallback(async (influencerId: string) => {
    try {
      // Optimistic update
      setRelationships(prev => prev.filter(rel => rel.influencer_id !== influencerId))

      // Make actual API call
      await crmQueries.removeFromCRM(influencerId)
    } catch (err) {
      // Revert optimistic update on error
      await fetchRelationships()
      console.error('Failed to remove from CRM:', err)
      throw err
    }
  }, [fetchRelationships])

  // Check if influencer is in CRM
  const isInCRM = useCallback((influencerId: string) => {
    return relationships.some(rel => rel.influencer_id === influencerId)
  }, [relationships])

  // Get relationship by influencer ID
  const getRelationship = useCallback((influencerId: string) => {
    return relationships.find(rel => rel.influencer_id === influencerId)
  }, [relationships])

  // Filter relationships by status
  const filterByStatus = useCallback((status?: string) => {
    if (!status) return relationships
    return relationships.filter(rel => rel.status === status)
  }, [relationships])

  // Get CRM stats
  const stats = {
    total: relationships.length,
    draft: relationships.filter(r => r.status === 'draft').length,
    sent: relationships.filter(r => r.status === 'sent').length,
    replied: relationships.filter(r => r.status === 'replied').length,
    interested: relationships.filter(r => r.status === 'interested').length,
    ignored: relationships.filter(r => r.status === 'ignored').length,
  }

  // Load data on mount
  useEffect(() => {
    fetchRelationships()
  }, [fetchRelationships])

  return {
    relationships,
    isLoading,
    error,
    addToCRM,
    updateRelationship,
    removeFromCRM,
    isInCRM,
    getRelationship,
    filterByStatus,
    refresh: fetchRelationships,
    stats
  }
}
