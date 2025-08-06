'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { BrandProfileNavigation } from '@/components/brand/BrandProfileNavigation'
import { SearchForm } from '@/components/search/SearchForm'
import { SearchResults } from '@/components/search/SearchResults'
import { useInfluencerSearch } from '@/hooks/useInfluencerSearch'
import { BusinessProfile } from '@/types/businessProfile'

export default function BrandSearchPage() {
  const params = useParams()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profile, setProfile] = useState<BusinessProfile | null>(null)
  const { results, isLoading: isSearching, search } = useInfluencerSearch()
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

  const handleViewDetails = (id: string) => {
    const influencer = results.find((inf: any) => inf.id === id);
    if (influencer?.username) {
      window.open(`https://www.reddit.com/user/${influencer.username}`, '_blank');
    }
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

          {/* Profile Context Summary */}
          <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card border border-border p-4 rounded-lg border-l-4 border-l-blue-500">
              <h3 className="font-medium text-foreground">Industry Focus</h3>
              <p className="text-sm text-muted-foreground mt-1">{profile.industry}</p>
            </div>
            <div className="bg-card border border-border p-4 rounded-lg border-l-4 border-l-green-500">
              <h3 className="font-medium text-foreground">Target Audience</h3>
              <p className="text-sm text-muted-foreground mt-1">{profile.target_audience}</p>
            </div>
            {profile.collaboration_budget && (
              <div className="bg-card border border-border p-4 rounded-lg border-l-4 border-l-purple-500">
                <h3 className="font-medium text-foreground">Budget Range</h3>
                <p className="text-sm text-muted-foreground mt-1">{profile.collaboration_budget}</p>
              </div>
            )}
          </div>

          {/* Search Interface */}
          <div className="space-y-8">
            <SearchForm 
              onSearch={(query) => {
                if (!query && profileId) {
                  search({ business_profile_id: profileId });
                } else {
                  search({ query, business_profile_id: profileId });
                }
              }}
              isLoading={isSearching}
            />
            
            <SearchResults 
              results={results}
              isLoading={isSearching}
              onViewDetails={handleViewDetails}
              businessProfileId={profileId}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
