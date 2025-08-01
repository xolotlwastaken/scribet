'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BusinessProfile } from '@/types/businessProfile'
import { BusinessProfileForm } from '@/components/brand/BusinessProfileForm'
import { Dialog } from '@/components/ui/dialog'

interface BusinessProfileGridProps {
  profiles: BusinessProfile[]
  isLoading: boolean
  onCreateProfile: (profileData: Omit<BusinessProfile, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'archived'>) => Promise<void>
  creating: boolean
}

export function BusinessProfileGrid({ 
  profiles, 
  isLoading, 
  onCreateProfile, 
  creating 
}: BusinessProfileGridProps) {
  const router = useRouter()
  const [showCreateModal, setShowCreateModal] = useState(false)

  const handleSelectProfile = (id: string) => {
    router.push(`/dashboard/brand/${id}/outreach`)
  }

  const handleCreate = async (profileData: Omit<BusinessProfile, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'archived'>) => {
    await onCreateProfile(profileData)
    setShowCreateModal(false)
  }

  if (isLoading) {
    return <div className="text-center text-muted-foreground">Loading profiles...</div>
  }

  return (
    <>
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
                  onSubmit={handleCreate}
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
    </>
  )
}
