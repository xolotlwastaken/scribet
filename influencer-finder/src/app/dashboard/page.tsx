'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getDefaultDashboardPath, getRegistrationNextStep } from '@/lib/utils/role-helpers'

export default function DashboardPage() {
  const router = useRouter()

  useEffect(() => {
    const redirectUser = async () => {
      const supabase = createClient()
      
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        console.log('Dashboard: Session check', { session: !!session, user: session?.user?.email, error })
        const user = session?.user

        if (!user) {
          console.log('Dashboard: No user found, redirecting to login')
          router.push('/auth/login')
          return
        }

        console.log('Dashboard: User found', { 
          email: user.email, 
          metadata: user.user_metadata,
          userType: user.user_metadata?.user_type 
        })

        // Check if user needs to complete registration steps
        const nextStep = getRegistrationNextStep(user)
        console.log('Dashboard: Next step determined', nextStep)
        
        if (nextStep !== '/dashboard/brand' && nextStep !== '/dashboard/influencer') {
          console.log('Dashboard: Redirecting to', nextStep)
          router.push(nextStep)
          return
        }

        // Redirect to appropriate dashboard
        const dashboardPath = getDefaultDashboardPath(user)
        console.log('Dashboard: Final redirect to', dashboardPath)
        router.replace(dashboardPath)
      } catch (error) {
        console.error('Dashboard redirect error:', error)
        router.push('/auth/login')
      }
    }

    redirectUser()
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary shadow-blue-glow mx-auto"></div>
        <h2 className="text-xl font-semibold text-foreground">Redirecting to your dashboard...</h2>
        <p className="text-muted-foreground">Please wait while we set things up for you</p>
      </div>
    </div>
  )
}
