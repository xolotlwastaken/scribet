'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { BrandProfileNavigation } from '@/components/brand/BrandProfileNavigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BusinessProfileForm } from '@/components/brand/BusinessProfileForm'
import { BusinessProfile } from '@/types/businessProfile'
import { Button } from '@/components/ui/button'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { useToast } from '@/components/ui/toast-provider'

export default function BrandSettingsPage() {
  const params = useParams()
  const router = useRouter()
  const { showSuccess, showError } = useToast()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profile, setProfile] = useState<BusinessProfile | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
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

  const handleUpdateProfile = async (updatedProfile: Omit<BusinessProfile, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'archived'>) => {
    if (!user || !profile) return
    
    setIsUpdating(true)
    try {
      const response = await fetch(`/api/business-profiles?id=eq.${profileId}&user_id=eq.${user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedProfile),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update profile')
      }

      const result = await response.json()
      setProfile(result.business_profile)
      showSuccess('Profile updated successfully!', 'Success')
    } catch (error) {
      console.error('Failed to update profile:', error)
      showError(
        error instanceof Error ? error.message : 'Failed to update profile. Please try again.',
        'Update Failed'
      )
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDeleteProfile = async () => {
    if (!user || !profile) return
    
    setIsDeleting(true)
    try {
      const supabase = createClient()
      
      // Delete the business profile (this will cascade delete related outreach records due to foreign key constraints)
      const { error } = await supabase
        .from('business_profiles')
        .delete()
        .eq('id', profileId)
        .eq('user_id', user.id)

      if (error) {
        throw error
      }

      showSuccess('Business profile deleted successfully!', 'Profile Deleted')
      router.push('/dashboard/brand')
    } catch (error) {
      console.error('Failed to delete profile:', error)
      showError(
        error instanceof Error ? error.message : 'Failed to delete profile. Please try again.',
        'Delete Failed'
      )
    } finally {
      setIsDeleting(false)
      setShowDeleteConfirm(false)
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
        <div className="max-w-4xl mx-auto">
          <BrandProfileNavigation 
            profileId={profileId} 
            profileName={profile.company_name} 
          />

          <div className="space-y-8">
          </div>

          <div className="space-y-8">
            {/* Profile Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
              </CardHeader>
              <CardContent>
                <BusinessProfileForm
                  initialProfile={profile}
                  onSubmit={handleUpdateProfile}
                  isLoading={isUpdating}
                  submitLabel={isUpdating ? "Updating..." : "Update Profile"}
                />
              </CardContent>
            </Card>

            {/* Danger Zone */}
            <Card className="border-red-200">
              <CardHeader>
                <CardTitle className="text-red-600 flex items-center">
                  <AlertTriangle className="mr-2 h-5 w-5" />
                  Danger Zone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-medium text-red-900 mb-2">Delete Business Profile</h3>
                  <p className="text-sm text-red-700 mb-4">
                    Permanently delete this business profile and all associated outreach data. 
                    This action cannot be undone.
                  </p>
                  
                  {!showDeleteConfirm ? (
                    <Button
                      variant="destructive"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="flex items-center"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Profile
                    </Button>
                  ) : (
                    <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                      <p className="text-sm text-red-800 mb-4">
                        Are you absolutely sure? This will permanently delete the business profile 
                        "{profile.company_name}" and all associated outreach records.
                      </p>
                      <div className="flex gap-3">
                        <Button
                          variant="destructive"
                          onClick={handleDeleteProfile}
                          disabled={isDeleting}
                        >
                          {isDeleting ? 'Deleting...' : 'Yes, Delete Forever'}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowDeleteConfirm(false)}
                          disabled={isDeleting}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
