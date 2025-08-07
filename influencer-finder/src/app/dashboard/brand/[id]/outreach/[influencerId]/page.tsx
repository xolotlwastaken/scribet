'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { crmQueries } from '@/lib/supabase/crm-queries'
import { CRMRelationship } from '@/types/influencer'
import { BusinessProfile } from '@/types/businessProfile'
import { formatNumber } from '@/lib/utils'
import { 
  ArrowLeft, 
  CheckCircle, 
  Users, 
  Calendar,
  MessageCircle,
  ExternalLink,
  Clock,
  Mail,
  UserPlus
} from 'lucide-react'
import Image from 'next/image'
import { StatusUpdateDialog } from '@/components/crm/StatusUpdateDialog'

const STATUS_CONFIG = {
  draft: { 
    label: 'Not Contacted', 
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: Clock
  },
  sent: { 
    label: 'Reached Out', 
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: Mail
  },
  replied: { 
    label: 'Responded', 
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: MessageCircle
  },
  interested: { 
    label: 'Interested', 
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: UserPlus
  },
  ignored: { 
    label: 'No Response', 
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: Clock
  }
}

export default function BrandInfluencerRelationshipPage() {
  const params = useParams()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [relationship, setRelationship] = useState<CRMRelationship | null>(null)
  const [profile, setProfile] = useState<BusinessProfile | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const profileId = params.id as string
  const influencerId = params.influencerId as string

  useEffect(() => {
    const supabase = createClient()
    
    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (!session?.user) {
        router.push('/auth/login')
        return
      }

      try {
        // Verify user owns this business profile
        const { data: profileData, error: profileError } = await supabase
          .from('business_profiles')
          .select('*')
          .eq('id', profileId)
          .eq('user_id', session.user.id)
          .single()

        if (profileError || !profileData) {
          router.push('/dashboard/brand')
          return
        }

        setProfile(profileData)

        // Get the CRM relationship - filter by business profile to avoid duplicates
        const rel = await crmQueries.getCRMRelationship(influencerId, profileId)
        if (!rel) {
          router.push(`/dashboard/brand/${profileId}/outreach`)
          return
        }
        setRelationship(rel)
      } catch (error) {
        console.error('Failed to load relationship:', error)
        router.push(`/dashboard/brand/${profileId}/outreach`)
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
  }, [router, profileId, influencerId])

  const handleStatusUpdate = async (updates: {
    status?: 'draft' | 'sent' | 'replied' | 'interested' | 'ignored'
    notes?: string | null
    message_content?: string | null
    contacted_at?: string
  }) => {
    if (!relationship) return
    
    setIsUpdating(true)
    try {
      const updatedRelationship = await crmQueries.updateRelationship(influencerId, updates, profileId)
      setRelationship(updatedRelationship)
      setIsDialogOpen(false)
    } catch (error) {
      console.error('Failed to update status:', error)
    } finally {
      setIsUpdating(false)
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not set'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary shadow-blue-glow"></div>
      </div>
    )
  }

  if (!relationship || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Relationship Not Found</h1>
            <Button onClick={() => router.push(`/dashboard/brand/${profileId}/outreach`)}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Outreach
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const { influencer } = relationship
  const statusConfig = STATUS_CONFIG[relationship.status]
  const StatusIcon = statusConfig.icon

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header with Business Profile Context */}
          <div className="mb-6">
            <div className="text-sm text-muted-foreground mb-2">
              {profile.company_name} • Outreach Management
            </div>
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={() => router.push(`/dashboard/brand/${profileId}/outreach`)}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Outreach
              </Button>
              <Button onClick={() => setIsDialogOpen(true)} disabled={isUpdating}>
                <MessageCircle className="mr-2 h-4 w-4" />
                Update Status
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Profile Card */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-start space-x-6">
                    <div className="relative">
                      <Image
                        src={influencer.profile_image_url || '/default-avatar.png'}
                        alt={influencer.display_name || influencer.username}
                        width={80}
                        height={80}
                        className="rounded-full"
                      />
                      {influencer.verified && (
                        <CheckCircle className="absolute -bottom-1 -right-1 h-6 w-6 text-blue-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-2xl">
                        {influencer.display_name || influencer.username}
                      </CardTitle>
                      <p className="text-lg text-muted-foreground">@{influencer.username}</p>
                      <div className="flex items-center space-x-6 mt-4 text-muted-foreground">
                        <div className="flex items-center">
                          <Users className="mr-2 h-4 w-4" />
                          <span>{formatNumber(influencer.follower_count || 0)} followers</span>
                        </div>
                        <div className="flex items-center">
                          <MessageCircle className="mr-2 h-4 w-4" />
                          <span>{formatNumber(influencer.tweet_count || 0)} tweets</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge className={`${statusConfig.color} border mb-2`} variant="outline">
                        <StatusIcon className="mr-1 h-3 w-3" />
                        {statusConfig.label}
                      </Badge>
                      <div>
                        <Button variant="outline" size="sm" asChild>
                          <a 
                            href={`https://www.reddit.com/user/${influencer.username}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="mr-1 h-3 w-3" />
                            View Profile
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-6">
                  {/* Bio */}
                  {influencer.bio && (
                    <div>
                      <h3 className="font-semibold mb-2">Bio</h3>
                      <p className="text-muted-foreground">{influencer.bio}</p>
                    </div>
                  )}

                  {/* Topics */}
                  {influencer.topics && influencer.topics.length > 0 && (
                    <div>
                      <h3 className="font-semibold mb-2">Topics</h3>
                      <div className="flex flex-wrap gap-2">
                        {influencer.topics.map((topic) => (
                          <Badge key={topic} variant="secondary">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Message Content */}
                  {relationship.message_content && (
                    <div>
                      <h3 className="font-semibold mb-2">Outreach Message</h3>
                      <div className="bg-muted p-4 rounded-md">
                        <p className="whitespace-pre-wrap">{relationship.message_content}</p>
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  {relationship.notes && (
                    <div>
                      <h3 className="font-semibold mb-2">Personal Notes</h3>
                      <div className="bg-muted p-4 rounded-md">
                        <p className="whitespace-pre-wrap">{relationship.notes}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Business Profile Context Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Campaign Context</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm font-medium">Business Profile</p>
                    <p className="text-sm text-muted-foreground">{profile.company_name}</p>
                  </div>
                  {profile.industry && (
                    <div>
                      <p className="text-sm font-medium">Industry</p>
                      <p className="text-sm text-muted-foreground">{profile.industry}</p>
                    </div>
                  )}
                  {profile.target_audience && (
                    <div>
                      <p className="text-sm font-medium">Target Audience</p>
                      <p className="text-sm text-muted-foreground">{profile.target_audience}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Timeline Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="mr-2 h-5 w-5" />
                    Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start space-x-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Added to Outreach</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(relationship.created_at)}
                        </p>
                      </div>
                    </div>
                    
                    {relationship.contacted_at && (
                      <div className="flex items-start space-x-3">
                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">First Contact</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(relationship.contacted_at)}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex items-start space-x-3">
                      <div className="w-2 h-2 bg-gray-400 rounded-full mt-2"></div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">Last Updated</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(relationship.updated_at)}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Stats Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Followers</span>
                    <span className="text-sm font-medium">
                      {formatNumber(influencer.follower_count || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Following</span>
                    <span className="text-sm font-medium">
                      {formatNumber(influencer.following_count || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Tweets</span>
                    <span className="text-sm font-medium">
                      {formatNumber(influencer.tweet_count || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Verified</span>
                    <span className="text-sm font-medium">
                      {influencer.verified ? 'Yes' : 'No'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <StatusUpdateDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        relationship={relationship}
        onUpdate={handleStatusUpdate}
        isLoading={isUpdating}
      />
    </div>
  )
}
