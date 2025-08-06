'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Mail, 
  Clock, 
  MessageSquare, 
  ExternalLink,
  Building,
  Calendar,
  Loader2,
  ArrowRight
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { format, parseISO } from 'date-fns'
import { useRouter } from 'next/navigation'

interface OutreachRequest {
  id: string
  user_id: string
  influencer_id: string
  status: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
  message_content: string
  notes: string | null
  contacted_at: string | null
  created_at: string
  updated_at: string
  business_profile: {
    id: string
    company_name: string
    company_description: string
    website: string
  }
}

interface OutreachNotificationProps {
  className?: string
}

export function OutreachNotification({ className }: OutreachNotificationProps) {
  const [outreachRequests, setOutreachRequests] = useState<OutreachRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  // Fetch outreach requests for the current influencer
  const fetchOutreachRequests = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Use the influencer-specific API endpoint
      const response = await fetch('/api/outreach/influencer', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch outreach requests')
      }

      const data = await response.json()
      setOutreachRequests(data.outreach || [])
    } catch (err) {
      console.error('Failed to fetch outreach requests:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch outreach requests')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchOutreachRequests()
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent': return 'bg-blue-100 text-blue-800'
      case 'replied': return 'bg-green-100 text-green-800'
      case 'interested': return 'bg-emerald-100 text-emerald-800'
      case 'ignored': return 'bg-gray-100 text-gray-800'
      case 'draft': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const pendingRequests = outreachRequests.filter(req => req.status === 'sent')
  const recentRequests = outreachRequests.slice(0, 3) // Show most recent 3 requests

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>Collaboration Requests</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>Collaboration Requests</span>
            {pendingRequests.length > 0 && (
              <Badge className="bg-red-100 text-red-800">
                {pendingRequests.length} new
              </Badge>
            )}
          </CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => router.push('/dashboard/influencer/requests')}
            className="flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="text-center py-8 text-red-600">
            <p className="text-sm">{error}</p>
            <Button 
              variant="outline" 
              size="sm"
              onClick={fetchOutreachRequests}
              className="mt-4"
            >
              Try Again
            </Button>
          </div>
        )}

        {!error && outreachRequests.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No collaboration requests yet</p>
            <p className="text-sm">Complete your profile to start receiving requests from brands</p>
          </div>
        )}

        {!error && recentRequests.length > 0 && (
          <div className="space-y-4">

            {recentRequests.map((request) => (
              <div
                key={request.id}
                className="border border-muted-200 rounded-xl p-6 bg-muted shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-4">
                    <div className="bg-primary/10 p-4 rounded-full border border-muted-200">
                      <Building className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-lg text-foreground">
                          {request.business_profile?.company_name || 'Unknown Brand'}
                        </h4>
                        {request.status === 'sent' && (
                          <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-semibold bg-accent text-accent-foreground border border-accent">New</span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {request.business_profile?.company_description}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(request.status)}>
                    {request.status === 'sent' ? 'New' : request.status}
                  </Badge>
                </div>
                <div className="bg-background p-4 rounded-lg border border-muted-200 mb-3">
                  <p className="text-base text-foreground line-clamp-2">
                    {request.message_content || 'No message provided'}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {format(parseISO(request.created_at), 'MMM d, yyyy')}
                    </span>
                  </div>
                  {request.status === 'sent' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => router.push('/dashboard/influencer/requests')}
                      className="h-7 px-4 text-xs font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 border-none shadow-none"
                    >
                      Respond
                    </Button>
                  )}
                </div>
              </div>
            ))}
            
            {outreachRequests.length > 3 && (
              <div className="text-center pt-4 border-t">
                <Button 
                  variant="ghost" 
                  onClick={() => router.push('/dashboard/influencer/requests')}
                  className="text-sm"
                >
                  View {outreachRequests.length - 3} more requests
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
