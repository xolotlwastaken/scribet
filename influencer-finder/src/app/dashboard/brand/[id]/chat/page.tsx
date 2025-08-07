'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams, useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { BrandProfileNavigation } from '@/components/brand/BrandProfileNavigation'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { ChatInterface } from '@/components/chat'
import { MessageCircle, Users, Clock, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { BusinessProfile } from '@/types/businessProfile'

function BrandChatPageContent() {
  const searchParams = useSearchParams()
  const params = useParams()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profile, setProfile] = useState<BusinessProfile | null>(null)
  const conversationId = searchParams.get('conversation')
  const brandId = params.id as string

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
        // Fetch business profile
        const { data: businessProfile, error } = await supabase
          .from('business_profiles')
          .select('*')
          .eq('id', brandId)
          .eq('user_id', session.user.id)
          .single()

        if (error || !businessProfile) {
          console.error('Error fetching business profile:', error)
          router.push('/dashboard/brand')
          return
        }

        setProfile(businessProfile)
      } catch (error) {
        console.error('Error in useEffect:', error)
        router.push('/dashboard/brand')
      } finally {
        setIsLoading(false)
      }
    })
  }, [brandId, router])

  const handleBrandClick = () => {
    router.push('/dashboard/brand')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/4" />
            <div className="h-[600px] bg-muted rounded" />
          </div>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Profile Not Found</h1>
            <p className="text-muted-foreground">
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
        <div className="max-w-6xl mx-auto">
          <BrandProfileNavigation 
            profileId={brandId} 
            profileName={profile.company_name} 
          />

          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Brand Messages</h1>
                <p className="text-muted-foreground mt-2">
                  Communicate with influencers for this brand profile
                </p>
              </div>
        
        {/* Quick Stats */}
        <div className="flex space-x-4">
          <div className="text-center">
            <div className="flex items-center space-x-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              <span className="text-2xl font-bold">--</span>
            </div>
            <p className="text-sm text-muted-foreground">Active Chats</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-green-500" />
              <span className="text-2xl font-bold">--</span>
            </div>
            <p className="text-sm text-muted-foreground">Responded</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-orange-500" />
              <span className="text-2xl font-bold">--</span>
            </div>
            <p className="text-sm text-muted-foreground">Pending</p>
          </div>
        </div>
      </div>

      {/* Features Banner */}
      <Card className="bg-gradient-to-r from-primary/10 to-blue-600/10 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg mb-2">Real-time Messaging</h3>
              <p className="text-muted-foreground">
                Connect instantly with influencers, negotiate rates, and manage collaborations for this brand.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="default" className="bg-green-500">
                <TrendingUp className="w-3 h-3 mr-1" />
                Live
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chat Interface */}
      <Card className="min-h-[600px]">
        <ChatInterface 
          className="h-[600px]" 
          initialConversationId={conversationId || undefined}
          brandProfileId={brandId}
        />
      </Card>

      {/* Tips */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">💡 Brand Messaging Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold mb-2">Best Practices</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Be clear about brand guidelines and expectations</li>
                <li>• Share relevant brand assets and style guides</li>
                <li>• Discuss content approval processes upfront</li>
                <li>• Provide clear timelines and deliverables</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Collaboration Features</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Real-time messaging and notifications</li>
                <li>• File sharing for briefs and brand assets</li>
                <li>• Message history for all brand conversations</li>
                <li>• Integration with your CRM and outreach data</li>
              </ul>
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

export default function BrandChatPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-muted rounded w-1/4" />
              <div className="h-[600px] bg-muted rounded" />
            </div>
          </div>
        </div>
      </div>
    }>
      <BrandChatPageContent />
    </Suspense>
  )
}
