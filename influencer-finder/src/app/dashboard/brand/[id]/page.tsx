
"use client";
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { User, Users, BarChart3 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BusinessProfile } from '@/types/businessProfile';
import { BusinessProfileForm } from '@/components/brand/BusinessProfileForm';
// import { Header } from '@/components/layout/Header';
import { useAuth } from '@/hooks/useAuth';
import { useInfluencerSearch } from '@/hooks/useInfluencerSearch';
import { useCRMData } from '@/hooks/useCRMData';
import { SearchForm } from '@/components/search/SearchForm';
import { SearchResults } from '@/components/search/SearchResults';
import { CRMDashboard } from '@/components/crm/CRMDashboard';
import { useToast } from '@/components/ui/toast-provider';

const TABS = [
  { key: "Profile", label: "Profile", icon: User },
  { key: "Influencers", label: "Influencers", icon: Users },
  { key: "CRM", label: "CRM", icon: BarChart3 },
];

export default function BrandProfilePage() {
  const router = useRouter();
  const params = useParams();
  const { showSuccess, showError } = useToast();
  const id = params?.id as string;
  const [tab, setTab] = useState("Profile");
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { user, loading: authLoading } = useAuth();

  // Influencer search state
  const {
    results: influencerResults,
    isLoading: searchLoading,
    error: searchError,
    search: doSearch,
  } = useInfluencerSearch();

  // CRM data (scoped to this business profile in future)
  const {
    relationships,
    isLoading: crmLoading,
    error: crmError,
    addToCRM,
    updateRelationship,
    removeFromCRM,
    isInCRM,
    getRelationship,
    filterByStatus,
    refresh: refreshCRM,
    stats,
  } = useCRMData(profile?.id);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const supabase = createClient();
    supabase
      .from('business_profiles')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        setProfile(data || null);
        setLoading(false);
      });
  }, [id]);

  if (loading || authLoading) return <div className="p-8 text-center">Loading...</div>;
  if (!profile) return <div className="p-8 text-center text-destructive">Profile not found.</div>;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar with brand title */}
      <div className="w-full h-16 flex items-center px-8 border-b border-border bg-card/80 sticky top-0 z-40">
        <button
          className="flex items-center group"
          onClick={() => router.push('/dashboard/brand')}
        >
          <h1 className="text-2xl font-bold text-foreground group-hover:underline transition-all">{profile.company_name}</h1>
          <span className="ml-4 px-2 py-1 rounded bg-muted text-muted-foreground text-xs">{profile.industry}</span>
        </button>
      </div>
      <div className="flex flex-1 min-h-0">
        {/* Side nav */}
        <nav
          className={`bg-card border-r border-border flex flex-col py-8 gap-2 transition-all duration-200 ${sidebarExpanded ? 'w-56 px-4' : 'w-16 px-2'}`}
          onMouseEnter={() => setSidebarExpanded(true)}
          onMouseLeave={() => setSidebarExpanded(false)}
        >
          {TABS.map((tabObj) => {
            const Icon = tabObj.icon;
            const isActive = tab === tabObj.key;
            return (
              <button
                key={tabObj.key}
                className={`flex items-center gap-3 px-3 py-2 rounded font-medium transition-colors w-full ${isActive ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:bg-muted'}`}
                onClick={() => setTab(tabObj.key)}
                type="button"
                aria-label={tabObj.label}
              >
                <Icon className="h-5 w-5" />
                {sidebarExpanded && <span>{tabObj.label}</span>}
              </button>
            );
          })}
        </nav>
        {/* Main content */}
        <main className="flex-1 p-8 overflow-y-auto">
          {tab === "Profile" && (
            <div>
              <h2 className="text-2xl font-bold mb-4">Brand/Product Information</h2>
              <BusinessProfileForm
                initialProfile={profile}
                onSubmit={async (updatedProfile) => {
                  if (!profile?.id) return;
                  try {
                    const response = await fetch(`/api/business-profiles?id=eq.${profile.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(updatedProfile),
                    });
                    if (!response.ok) {
                      const errorData = await response.json();
                      throw new Error(errorData.error || 'Failed to update profile');
                    }
                    const result = await response.json();
                    setProfile(result.business_profile);
                    showSuccess('Profile updated successfully!', 'Success');
                  } catch (err) {
                    console.error('Failed to update profile:', err);
                    showError(
                      err instanceof Error ? err.message : 'Failed to update profile. Please try again.',
                      'Update Failed'
                    );
                  }
                }}
                submitLabel="Save Changes"
              />
            </div>
          )}

          {tab === "Influencers" && (
            <div>
              <h2 className="text-2xl font-bold mb-4">Recommended Influencers</h2>
              <div className="mb-6">
                <SearchForm
                  onSearch={(query) => {
                    // If query is empty, use business_profile_id for recommendations
                    if (!query && profile?.id) {
                      doSearch({ business_profile_id: profile.id });
                    } else {
                      doSearch({ query, business_profile_id: profile?.id });
                    }
                  }}
                  isLoading={searchLoading}
                />
              </div>
              <SearchResults
                results={influencerResults}
                isLoading={searchLoading}
                onViewDetails={() => {}}
              />
              {searchError && <div className="text-destructive mt-4">{searchError}</div>}
            </div>
          )}
          {tab === "CRM" && (
            <div>
              <CRMDashboard onViewDetails={() => {}} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
