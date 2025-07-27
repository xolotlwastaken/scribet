'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { UserTypeSelector } from '@/components/auth/UserTypeSelector'
import { useAuth } from '@/hooks/useAuth'
import { UserRole } from '@/types/user'
import { createClient } from '@/lib/supabase/client'
import { Loader2 } from 'lucide-react'

export default function OnboardingPage() {
  const { user, loading, error } = useAuth()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  const handleUserTypeSelect = async (userType: UserRole) => {
    setIsLoading(true)
    
    try {
      // Update user metadata with selected role
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          user_type: userType,
          verified_accounts: [],
          registration_completed: false,
          onboarding_complete: false
        }
      })

      if (updateError) {
        console.error('Error updating user type:', updateError)
        return
      }

      // Redirect to role-specific onboarding
      if (userType === 'influencer') {
        router.push('/onboarding/influencer')
      } else {
        router.push('/onboarding/brand')
      }
    } catch (error) {
      console.error('Error selecting user type:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="mt-4 text-muted-foreground">Loading your account...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center text-destructive">
          <p>Authentication error: {error}</p>
        </div>
      </div>
    )
  }

  if (!user) {
    router.push('/auth/login')
    return null
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            <span className="gradient-text">Welcome to Our Platform!</span>
          </h1>
          <p className="text-muted-foreground text-lg">
            Let's get your account set up. First, tell us what type of account you need.
          </p>
        </div>

        <UserTypeSelector
          onSelect={handleUserTypeSelect}
          isLoading={isLoading}
        />
      </div>
    </div>
  )
}
