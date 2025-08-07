'use client'

import { useState, useEffect } from 'react'
import { UserRoleGuard } from '@/components/shared/UserRoleGuard'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { OutreachNotification } from '@/components/influencer/OutreachNotificationCompact'
import { OutreachTestPanel } from '@/components/influencer/OutreachTestPanel'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import { 
  UserCircle, 
  MessageSquare, 
  Settings, 
  TrendingUp,
  CheckCircle,
  Clock,
  DollarSign,
  Users,
  Mail
} from 'lucide-react'

export default function InfluencerDashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    acceptedRequests: 0,
    earnings: 0
  })
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      if (user) {
        fetchStats()
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) {
          fetchStats()
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/outreach/influencer', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        console.error('Failed to fetch stats')
        return
      }

      const data = await response.json()
      const requests = data.outreach || []
      
      setStats({
        totalRequests: requests.length,
        pendingRequests: requests.filter((r: any) => r.status === 'sent').length,
        acceptedRequests: requests.filter((r: any) => r.status === 'interested').length,
        earnings: 0 // This would need to be calculated based on accepted collaborations
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const quickActions = [
    {
      title: 'Manage Profile',
      description: 'Update your bio, niche, and availability',
      icon: UserCircle,
      href: '/dashboard/influencer/profile',
      color: 'bg-blue-500'
    },
    {
      title: 'Brand Messages',
      description: 'Chat with brands about collaborations',
      icon: Mail,
      href: '/dashboard/influencer/chat',
      color: 'bg-indigo-500'
    },
    {
      title: 'View Requests',
      description: 'See collaboration requests from brands',
      icon: MessageSquare,
      href: '/dashboard/influencer/requests',
      color: 'bg-green-500',
      badge: stats.pendingRequests > 0 ? stats.pendingRequests.toString() : undefined
    },
    {
      title: 'Settings',
      description: 'Manage rates, preferences, and notifications',
      icon: Settings,
      href: '/dashboard/influencer/settings',
      color: 'bg-purple-500'
    }
  ]

  const statCards = [
    {
      title: 'Total Requests',
      value: stats.totalRequests,
      icon: MessageSquare,
      color: 'text-blue-600'
    },
    {
      title: 'Pending',
      value: stats.pendingRequests,
      icon: Clock,
      color: 'text-yellow-600'
    },
    {
      title: 'Accepted',
      value: stats.acceptedRequests,
      icon: CheckCircle,
      color: 'text-green-600'
    },
    {
      title: 'Earnings',
      value: `$${stats.earnings}`,
      icon: DollarSign,
      color: 'text-purple-600'
    }
  ]

  return (
    <UserRoleGuard allowedRoles={['influencer']} requireRegistrationComplete={true}>
      <div className="min-h-screen bg-background">
        <Header user={user} />
        
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Welcome Section */}
            <div className="text-center space-y-4">
              <h1 className="text-4xl font-bold text-foreground">
                <span className="gradient-text">Welcome Back, Influencer!</span>
              </h1>
              <p className="text-xl text-muted-foreground">
                Manage your profile and collaboration opportunities
              </p>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {statCards.map((stat) => {
                const Icon = stat.icon
                return (
                  <Card key={stat.title}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">
                            {stat.title}
                          </p>
                          <p className="text-2xl font-bold">
                            {stat.value}
                          </p>
                        </div>
                        <Icon className={`h-8 w-8 ${stat.color}`} />
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Quick Actions */}
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-6">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {quickActions.map((action) => {
                  const Icon = action.icon
                  return (
                    <Card 
                      key={action.title}
                      className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:border-primary/50"
                      onClick={() => router.push(action.href)}
                    >
                      <CardHeader className="pb-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className={`p-3 rounded-lg ${action.color}`}>
                              <Icon className="h-6 w-6 text-white" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{action.title}</CardTitle>
                            </div>
                          </div>
                          {action.badge && (
                            <Badge variant="secondary" className="bg-red-100 text-red-800">
                              {action.badge}
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <p className="text-muted-foreground text-sm mb-4">
                          {action.description}
                        </p>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(action.href)
                          }}
                        >
                          Go to {action.title}
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>

            {/* Collaboration Requests */}
            <div className="mb-8">
              <OutreachNotification />
            </div>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="h-5 w-5" />
                  <span>Recent Activity</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No recent activity yet</p>
                  <p className="text-sm">Complete your profile to start receiving collaboration requests</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </UserRoleGuard>
  )
}
