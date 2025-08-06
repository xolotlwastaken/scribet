'use client'

import { UserRoleGuard } from '@/components/shared/UserRoleGuard'
import { Header } from '@/components/layout/Header'
import { SearchForm } from '@/components/search/SearchForm'
import { SearchResults } from '@/components/search/SearchResults'
import { useInfluencerSearch } from '@/hooks/useInfluencerSearch'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { BusinessProfile } from '@/types/businessProfile'
import { BusinessProfileGrid } from '@/components/brand/BusinessProfileGrid'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { useToast } from '@/components/ui/toast-provider'

export default function BrandDashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const router = useRouter()
  const { showSuccess, showError } = useToast()
  const { results, isLoading: isSearching, search } = useInfluencerSearch()
  const [profiles, setProfiles] = useState<BusinessProfile[]>([])
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null)
  const [loadingProfiles, setLoadingProfiles] = useState(false)
  const [creating, setCreating] = useState(false)
  
  // Create new business profile (calls onboarding API to ensure embedding is generated)
  const handleCreateProfile = async (profileData: Omit<BusinessProfile, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'archived'>) => {
    if (!user) return;
    setCreating(true);
    try {
      const response = await fetch('/api/auth/complete-brand-onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand_profile: profileData }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create profile');
      }
      
      const result = await response.json();
      const data = result.business_profile;
      setProfiles(prev => [...prev, data]);
      setActiveProfileId(data.id);
      showSuccess('Business profile created successfully!', 'Profile Created');
    } catch (err) {
      console.error('Failed to create profile:', err);
      showError(
        err instanceof Error ? err.message : 'Failed to create profile. Please try again.',
        'Creation Failed'
      );
    } finally {
      setCreating(false);
    }
  };

  // Fetch business profiles for the user
  useEffect(() => {
    if (!user) return;
    setLoadingProfiles(true);
    const supabase = createClient();
    supabase
      .from('business_profiles')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data) {
          setProfiles(data);
          if (data.length && !activeProfileId) {
            setActiveProfileId(data[0].id);
          }
        }
        setLoadingProfiles(false);
      });
  }, [user]);

  useEffect(() => {
    const supabase = createClient()
    
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const handleViewDetails = (id: string) => {
    router.push(`/dashboard/influencers/${id}`)
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold text-foreground">
              <span className="gradient-text">Your Brand Profiles</span>
            </h1>
            <p className="text-xl text-muted-foreground">
              Manage your business profiles and search for influencers by profile.
            </p>
          </div>

          {/* Brand/Product Grid */}
          <BusinessProfileGrid
            profiles={profiles}
            isLoading={loadingProfiles}
            onCreateProfile={handleCreateProfile}
            creating={creating}
          />

          {/* Influencer Search (scoped to active profile) */}
          {activeProfileId && (
            <>
              <div className="text-center space-y-4 mt-8">
                <h2 className="text-2xl font-bold text-foreground">Find Influencers for Selected Profile</h2>
                <p className="text-muted-foreground">Describe your product and discover relevant influencers using AI-powered semantic search.</p>
              </div>
              <SearchForm
                onSearch={(query) => {
                  if (!query && activeProfileId) {
                    search({ business_profile_id: activeProfileId });
                  } else {
                    search({ query, business_profile_id: activeProfileId });
                  }
                }}
                isLoading={isSearching}
              />
              {(results.length > 0 || isSearching) && (
                <SearchResults
                  results={results}
                  isLoading={isSearching}
                  onViewDetails={handleViewDetails}
                  businessProfileId={activeProfileId}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
