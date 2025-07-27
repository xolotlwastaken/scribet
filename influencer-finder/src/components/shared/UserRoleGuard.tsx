'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { UserRole } from '@/types/user'
import { getUserRole, getRegistrationNextStep } from '@/lib/utils/role-helpers'

interface UserRoleGuardProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
  requireRegistrationComplete?: boolean
  fallbackPath?: string
}

export function UserRoleGuard({ 
  children, 
  allowedRoles = ['brand', 'influencer'],
  requireRegistrationComplete = false,
  fallbackPath 
}: UserRoleGuardProps) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const currentUser = session?.user || null
        
        setUser(currentUser)
        
        if (!currentUser) {
          router.push('/auth/login')
          return
        }

        const userRole = getUserRole(currentUser)
        
        if (!userRole) {
          // Use proper routing logic instead of hardcoded register redirect
          const nextStep = getRegistrationNextStep(currentUser)
          router.push(nextStep)
          return
        }

        if (!allowedRoles.includes(userRole)) {
          const redirectPath = fallbackPath || (userRole === 'influencer' ? '/dashboard/influencer' : '/dashboard/brand')
          router.push(redirectPath)
          return
        }

        if (requireRegistrationComplete) {
          console.log('UserRoleGuard: Checking registration completion for user:', currentUser.email)
          const nextStep = getRegistrationNextStep(currentUser)
          console.log('UserRoleGuard: Next step is:', nextStep)
          console.log('UserRoleGuard: Expected dashboard path:', `/dashboard/${userRole}`)
          if (nextStep !== `/dashboard/${userRole}`) {
            console.log('UserRoleGuard: Registration not complete, redirecting to:', nextStep)
            router.push(nextStep)
            return
          }
        }

        setIsAuthorized(true)
      } catch (error) {
        console.error('Auth check error:', error)
        router.push('/auth/login')
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT') {
          router.push('/auth/login')
        } else if (event === 'SIGNED_IN') {
          checkAuth()
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [router, allowedRoles, requireRegistrationComplete, fallbackPath])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary shadow-blue-glow"></div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold text-foreground">Redirecting...</h2>
          <p className="text-muted-foreground">Checking your access permissions</p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
