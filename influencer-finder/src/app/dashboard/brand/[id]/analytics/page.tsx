'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { BrandProfileNavigation } from '@/components/brand/BrandProfileNavigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BusinessProfile } from '@/types/businessProfile'
import { 
  TrendingUp, 
  Users, 
  MessageCircle, 
  Target,
  Clock,
  Mail,
  UserPlus
} from 'lucide-react'

export default function BrandAnalyticsPage() {
  const params = useParams()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profile, setProfile] = useState<BusinessProfile | null>(null)
  const [analytics, setAnalytics] = useState({
    totalInfluencers: 0,
    activeOutreach: 0,
    responseRate: 0,
    interestedInfluencers: 0,
    statusBreakdown: {
      draft: 0,
      sent: 0,
      replied: 0,
      interested: 0,
      ignored: 0
    }
  })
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

        // Fetch analytics data for this business profile
        const { data: outreachData, error: outreachError } = await supabase
          .from('user_outreach')
          .select('status')
          .eq('user_id', session.user.id)
          .eq('business_profile_id', profileId)

        if (!outreachError && outreachData) {
          const statusBreakdown = {
            draft: 0,
            sent: 0,
            replied: 0,
            interested: 0,
            ignored: 0
          }

          outreachData.forEach(record => {
            if (record.status in statusBreakdown) {
              statusBreakdown[record.status as keyof typeof statusBreakdown]++
            }
          })

          const totalInfluencers = outreachData.length
          const sentOutreach = statusBreakdown.sent + statusBreakdown.replied + statusBreakdown.interested + statusBreakdown.ignored
          const responses = statusBreakdown.replied + statusBreakdown.interested
          const responseRate = sentOutreach > 0 ? (responses / sentOutreach) * 100 : 0

          setAnalytics({
            totalInfluencers,
            activeOutreach: sentOutreach,
            responseRate: Math.round(responseRate),
            interestedInfluencers: statusBreakdown.interested,
            statusBreakdown
          })
        }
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

  const statusCards = [
    {
      title: 'Not Contacted',
      value: analytics.statusBreakdown.draft,
      icon: Clock,
      color: 'text-gray-600'
    },
    {
      title: 'Reached Out',
      value: analytics.statusBreakdown.sent,
      icon: Mail,
      color: 'text-blue-600'
    },
    {
      title: 'Responded',
      value: analytics.statusBreakdown.replied,
      icon: MessageCircle,
      color: 'text-green-600'
    },
    {
      title: 'Interested',
      value: analytics.statusBreakdown.interested,
      icon: UserPlus,
      color: 'text-purple-600'
    }
  ]

  const handleBrandClick = () => {
    router.push('/dashboard')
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

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Influencers</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalInfluencers}</div>
                <p className="text-xs text-muted-foreground">
                  Added to your outreach list
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Outreach</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.activeOutreach}</div>
                <p className="text-xs text-muted-foreground">
                  Outreach messages sent
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Response Rate</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.responseRate}%</div>
                <p className="text-xs text-muted-foreground">
                  Of sent outreach messages
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Interested</CardTitle>
                <UserPlus className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.interestedInfluencers}</div>
                <p className="text-xs text-muted-foreground">
                  Expressed interest in collaboration
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Status Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Outreach Status Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {statusCards.map((status, index) => {
                    const Icon = status.icon
                    return (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Icon className={`h-5 w-5 ${status.color}`} />
                          <span className="font-medium">{status.title}</span>
                        </div>
                        <span className="text-2xl font-bold">{status.value}</span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Campaign Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h4 className="font-medium mb-2">Conversion Funnel</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Added to Outreach</span>
                        <span>{analytics.totalInfluencers}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-blue-600 h-2 rounded-full" style={{ width: '100%' }}></div>
                      </div>
                      
                      <div className="flex justify-between text-sm">
                        <span>Contacted</span>
                        <span>{analytics.activeOutreach}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full" 
                          style={{ 
                            width: analytics.totalInfluencers > 0 
                              ? `${(analytics.activeOutreach / analytics.totalInfluencers) * 100}%` 
                              : '0%' 
                          }}
                        ></div>
                      </div>
                      
                      <div className="flex justify-between text-sm">
                        <span>Interested</span>
                        <span>{analytics.interestedInfluencers}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-purple-600 h-2 rounded-full" 
                          style={{ 
                            width: analytics.totalInfluencers > 0 
                              ? `${(analytics.interestedInfluencers / analytics.totalInfluencers) * 100}%` 
                              : '0%' 
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Quick Actions</h4>
                    <div className="space-y-2">
                      <button
                        onClick={() => router.push(`/dashboard/brand/${profileId}/search`)}
                        className="w-full text-left px-3 py-2 text-sm border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Find More Influencers
                      </button>
                      <button
                        onClick={() => router.push(`/dashboard/brand/${profileId}/outreach`)}
                        className="w-full text-left px-3 py-2 text-sm border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Review Outreach Status
                      </button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
