'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { ChatInterface } from '@/components/chat'
import { MessageCircle, Briefcase, Star, DollarSign, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

function InfluencerChatPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [influencerProfile, setInfluencerProfile] = useState<any>(null)
  const conversationId = searchParams.get('conversation')

  useEffect(() => {
    const supabase = createClient()
    
    // Get initial session and verify influencer profile access
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (!session?.user) {
        router.push('/auth/login')
        return
      }

      try {
        // Check if user is an influencer
        const userType = session.user.user_metadata?.user_type
        if (userType !== 'influencer') {
          console.error('User is not an influencer')
          router.push('/dashboard')
          return
        }

        // Fetch influencer profile
        const { data: influencerProfile, error } = await supabase
          .from('influencers')
          .select('*')
          .eq('id', session.user.id)
          .single()

        if (error || !influencerProfile) {
          console.error('Error fetching influencer profile:', error)
          router.push('/dashboard/influencer')
          return
        }

        setInfluencerProfile(influencerProfile)
      } catch (error) {
        console.error('Error in useEffect:', error)
        router.push('/dashboard/influencer')
      } finally {
        setIsLoading(false)
      }
    })
  }, [router])

  const handleInfluencerClick = () => {
    router.push('/dashboard/influencer')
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

  if (!influencerProfile) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Profile Not Found</h1>
            <p className="text-muted-foreground">
              Your influencer profile doesn't exist or you don't have access to it.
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
        brandName={influencerProfile.display_name || 'Influencer'}
        onBrandClick={handleInfluencerClick}
      />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Brand Messages</h1>
                <p className="text-muted-foreground mt-2">
                  Connect with brands and manage your collaboration opportunities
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
                    <Briefcase className="w-5 h-5 text-blue-500" />
                    <span className="text-2xl font-bold">--</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Opportunities</p>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center space-x-2">
                    <Star className="w-5 h-5 text-yellow-500" />
                    <span className="text-2xl font-bold">--</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Partnerships</p>
                </div>
              </div>
            </div>

            {/* Features Banner */}
            <Card className="bg-gradient-to-r from-green-500/10 to-emerald-600/10 border-green-500/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Brand Partnerships</h3>
                    <p className="text-muted-foreground">
                      Engage with brands, negotiate collaborations, and build lasting partnerships through direct messaging.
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
                influencerProfileId={influencerProfile.id}
              />
            </Card>

            {/* Tips for Influencers */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">🚀 Collaboration Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 className="font-semibold mb-2">Maximizing Opportunities</h4>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• Respond quickly to brand inquiries</li>
                      <li>• Share your rate card and media kit</li>
                      <li>• Ask clarifying questions about campaigns</li>
                      <li>• Propose creative collaboration ideas</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2">Professional Communication</h4>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• Maintain professional tone</li>
                      <li>• Share portfolio examples</li>
                      <li>• Discuss content rights and usage</li>
                      <li>• Confirm deliverables and timelines</li>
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

export default function InfluencerChatPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="h-[600px] bg-muted rounded" />
        </div>
      </div>
    }>
      <InfluencerChatPageContent />
    </Suspense>
  )
}
