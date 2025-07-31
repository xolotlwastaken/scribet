'use client'

import { UserRoleGuard } from '@/components/shared/UserRoleGuard'
import { Header } from '@/components/layout/Header'
import { SearchForm } from '@/components/search/SearchForm'
import { SearchResults } from '@/components/search/SearchResults'
import { useInfluencerSearch } from '@/hooks/useInfluencerSearch'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { BusinessProfile } from '@/types/businessProfile'
// import { BusinessProfileList } from '@/components/brand/BusinessProfileList'
// import { BusinessProfileSelector } from '@/components/brand/BusinessProfileSelector'
import { BusinessProfileForm } from '@/components/brand/BusinessProfileForm'
import { Dialog } from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'

export default function BrandDashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const router = useRouter()
  const { results, isLoading: isSearching, search } = useInfluencerSearch()
  const [profiles, setProfiles] = useState<BusinessProfile[]>([])
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null)
  const [loadingProfiles, setLoadingProfiles] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<BusinessProfile | null>(null);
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
      setCreating(false);
      if (!response.ok) {
        alert('Failed to create profile');
        return;
      }
      const result = await response.json();
      const data = result.business_profile;
      setProfiles(prev => [...prev, data]);
      setActiveProfileId(data.id);
      setShowCreateModal(false);
      alert('Business profile created successfully.');
    } catch (err) {
      setCreating(false);
      alert('Failed to create profile');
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

  const handleSelectProfile = (id: string) => {
    setActiveProfileId(id);
    router.push(`/dashboard/brand/${id}`);
  };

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

  const handleStartOutreach = (id: string) => {
    router.push(`/dashboard/influencers/${id}?tab=outreach`)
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
          {loadingProfiles ? (
            <div className="text-center text-muted-foreground">Loading profiles...</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mt-8">
              {profiles.map((profile) => (
                <div
                  key={profile.id}
                  className="rounded-xl border bg-card p-6 shadow-md cursor-pointer hover:shadow-lg transition-all flex flex-col justify-between min-h-[180px]"
                  onClick={() => handleSelectProfile(profile.id)}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-xl font-bold text-foreground truncate">{profile.company_name}</h2>
                      <span className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">{profile.industry}</span>
                    </div>
                    <div className="text-sm text-muted-foreground mb-2 truncate">{profile.company_description}</div>
                    <div className="text-xs text-muted-foreground mb-1">
                      <span className="font-medium">Target:</span> {profile.target_audience}
                    </div>
                    {profile.preferred_niches.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        <span className="font-medium">Niches:</span> {profile.preferred_niches.join(', ')}
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex justify-end">
                    <span className="text-primary underline text-sm">Open Dashboard</span>
                  </div>
                </div>
              ))}
              {/* Add New Card */}
              <div
                className="rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/40 p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/60 min-h-[180px]"
                onClick={() => setShowCreateModal(true)}
              >
                <span className="text-3xl font-bold text-primary mb-2">+</span>
                <span className="text-muted-foreground">Add New Business Profile</span>
              </div>
            </div>
          )}



          {/* Create Profile Modal */}
          {showCreateModal && (
            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <div
                className="fixed top-0 left-0 right-0 bottom-0 z-[100] flex items-center justify-center"
                style={{ background: 'rgba(0,0,0,0.7)' }}
                onClick={() => setShowCreateModal(false)}
              >
                <div
                  className="bg-card rounded-lg p-6 w-full max-w-lg shadow-lg relative"
                  style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
                  onClick={e => e.stopPropagation()}
                >
                  <h2 className="text-xl font-bold mb-4">Create New Business Profile</h2>
                  <div
                    style={{ maxHeight: '70vh', overflowY: 'auto', paddingRight: 16 }}
                    className="pr-2"
                  >
                    <BusinessProfileForm
                      onSubmit={handleCreateProfile}
                      isLoading={creating}
                      submitLabel="Create Profile"
                    />
                  </div>
                  <button
                    className="mt-4 w-full py-2 rounded bg-muted text-foreground hover:bg-accent transition-colors font-medium"
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </Dialog>
          )}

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
                  onStartOutreach={handleStartOutreach}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
