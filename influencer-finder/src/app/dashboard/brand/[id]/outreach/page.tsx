'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { BrandProfileNavigation } from '@/components/brand/BrandProfileNavigation'
import { CRMDashboard } from '@/components/crm/CRMDashboard'
import { BusinessProfile } from '@/types/businessProfile'

export default function BrandOutreachPage() {
  const params = useParams()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profile, setProfile] = useState<BusinessProfile | null>(null)
  const profileId = params.id as string

  useEffect(() => {
    const supabase = createClient()
    
    // Get initial session and verify brand profile access
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (!session?.user) {
        router.push('/auth/login')
        return
      }

      try {
        // Verify user owns this business profile
        const { data: profileData, error } = await supabase
          .from('business_profiles')
          .select('*')
          .eq('id', profileId)
          .eq('user_id', session.user.id)
          .single()

        if (error || !profileData) {
          router.push('/dashboard/brand')
          return
        }

        setProfile(profileData)
      } catch (error) {
        console.error('Failed to load business profile:', error)
        router.push('/dashboard/brand')
      } finally {
        setIsLoading(false)
      }
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
        if (!session?.user && event !== 'INITIAL_SESSION') {
          router.push('/auth/login')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [router, profileId])

  const handleViewDetails = (influencerId: string) => {
    router.push(`/dashboard/brand/${profileId}/outreach/${influencerId}`)
  }

  const handleBrandClick = () => {
    router.push('/dashboard')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary shadow-blue-glow"></div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Business Profile Not Found</h1>
            <p className="text-muted-foreground mb-4">
              The business profile you're looking for doesn't exist or you don't have access to it.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user} 
        brandName={profile.company_name}
        onBrandClick={handleBrandClick}
      />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <BrandProfileNavigation 
            profileId={profileId} 
            profileName={profile.company_name} 
          />

          {/* CRM Dashboard - scoped to this business profile */}
          <CRMDashboard 
            onViewDetails={handleViewDetails}
            businessProfileId={profileId}
          />
        </div>
      </main>
    </div>
  )
}
