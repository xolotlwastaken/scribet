'use client'

import { useState, useEffect } from 'react'
import { UserRoleGuard } from '@/components/shared/UserRoleGuard'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { 
  ArrowLeft,
  Mail, 
  Clock, 
  MessageSquare, 
  Check, 
  X, 
  DollarSign,
  User,
  Calendar,
  Loader2,
  ExternalLink,
  Building,
  Globe,
  CheckCircle,
  XCircle,
  MessageCircle
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { User as SupabaseUser } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { useToast } from '@/components/ui/toast-provider'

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
  influencer: {
    id: string
    username: string
    display_name: string
    bio: string
    follower_count: number
    profile_image_url: string
    verified: boolean
    topics: string[]
  }
  business_profile: {
    id: string
    company_name: string
    company_description: string
    website: string
  }
}

export default function InfluencerRequestsPage() {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [requests, setRequests] = useState<OutreachRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<OutreachRequest | null>(null)
  const [isResponding, setIsResponding] = useState(false)
  const [responseMessage, setResponseMessage] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const router = useRouter()
  const { showSuccess, showError } = useToast()

  useEffect(() => {
    const supabase = createClient()
    
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (user) {
      fetchRequests()
    }
  }, [user])

  const fetchRequests = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch('/api/outreach/influencer', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to fetch requests')
      }

      const data = await response.json()
      setRequests(data.outreach || [])
    } catch (err) {
      console.error('Failed to fetch requests:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch requests')
      showError('Failed to load collaboration requests')
    } finally {
      setIsLoading(false)
    }
  }

  const handleResponse = async (requestId: string, status: 'replied' | 'interested' | 'ignored') => {
    setIsResponding(true)
    try {
      const response = await fetch('/api/outreach/influencer', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          outreach_id: requestId,
          status,
          response_message: responseMessage || undefined
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to respond to request')
      }

      // Update the local state
      setRequests(prev => prev.map(req => 
        req.id === requestId 
          ? { ...req, status, updated_at: new Date().toISOString() }
          : req
      ))

      setSelectedRequest(null)
      setResponseMessage('')
      
      const statusText = status === 'interested' ? 'accepted' : status
      showSuccess(`Request ${statusText} successfully`)
      
    } catch (err) {
      console.error('Failed to respond:', err)
      showError(err instanceof Error ? err.message : 'Failed to respond to request')
    } finally {
      setIsResponding(false)
    }
  }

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent': return <Clock className="h-4 w-4" />
      case 'replied': return <MessageCircle className="h-4 w-4" />
      case 'interested': return <CheckCircle className="h-4 w-4" />
      case 'ignored': return <XCircle className="h-4 w-4" />
      case 'draft': return <Mail className="h-4 w-4" />
      default: return <Mail className="h-4 w-4" />
    }
  }

  const filteredRequests = requests.filter(request => {
    switch (activeTab) {
      case 'pending': return request.status === 'sent'
      case 'responded': return ['replied', 'interested', 'ignored'].includes(request.status)
      default: return true
    }
  })

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'sent').length,
    responded: requests.filter(r => ['replied', 'interested', 'ignored'].includes(r.status)).length
  }

  if (isLoading) {
    return (
      <UserRoleGuard allowedRoles={['influencer']} requireRegistrationComplete={true}>
        <div className="min-h-screen bg-background">
          <Header user={user} />
          <main className="container mx-auto px-4 py-8">
            <div className="flex items-center justify-center min-h-[400px]">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          </main>
        </div>
      </UserRoleGuard>
    )
  }

  return (
    <UserRoleGuard allowedRoles={['influencer']} requireRegistrationComplete={true}>
      <div className="min-h-screen bg-background">
        <Header user={user} />
        
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => router.push('/dashboard/influencer')}
                  className="flex items-center space-x-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Dashboard</span>
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-foreground">
                    Collaboration Requests
                  </h1>
                  <p className="text-muted-foreground">
                    Manage incoming collaboration requests from brands
                  </p>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Requests</p>
                      <p className="text-2xl font-bold">{stats.total}</p>
                    </div>
                    <MessageSquare className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Pending</p>
                      <p className="text-2xl font-bold">{stats.pending}</p>
                    </div>
                    <Clock className="h-8 w-8 text-yellow-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Responded</p>
                      <p className="text-2xl font-bold">{stats.responded}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Requests List */}
            <Card>
              <CardHeader>
                <CardTitle>Requests</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Tab Buttons */}
                <div className="flex space-x-4 mb-6">
                  <Button 
                    variant={activeTab === 'all' ? 'default' : 'outline'}
                    onClick={() => setActiveTab('all')}
                    size="sm"
                  >
                    All ({stats.total})
                  </Button>
                  <Button 
                    variant={activeTab === 'pending' ? 'default' : 'outline'}
                    onClick={() => setActiveTab('pending')}
                    size="sm"
                  >
                    Pending ({stats.pending})
                  </Button>
                  <Button 
                    variant={activeTab === 'responded' ? 'default' : 'outline'}
                    onClick={() => setActiveTab('responded')}
                    size="sm"
                  >
                    Responded ({stats.responded})
                  </Button>
                </div>
                
                {/* Tab Content */}
                <div>
                  {error && (
                    <div className="text-center py-8 text-red-600">
                      <p>{error}</p>
                      <Button 
                        variant="outline" 
                        onClick={fetchRequests}
                        className="mt-4"
                      >
                        Try Again
                      </Button>
                    </div>
                  )}

                  {!error && filteredRequests.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">No requests found</p>
                      <p className="text-sm">
                        {activeTab === 'pending' && 'No pending collaboration requests'}
                        {activeTab === 'responded' && 'No responded requests yet'}
                        {activeTab === 'all' && 'No collaboration requests yet'}
                      </p>
                    </div>
                  )}

                    <div className="space-y-4">
                      {filteredRequests.map((request) => (
                        <Card key={request.id} className="rounded-xl border border-muted-200 bg-background shadow-sm hover:shadow-md transition-shadow">
                          <CardContent className="p-6 md:p-8">
                            <div className="flex items-start gap-4 md:gap-6">
                              {/* Brand Icon */}
                              <div className="flex-shrink-0">
                                <div className="bg-primary/10 p-3 md:p-4 rounded-full border border-muted-200 flex items-center justify-center">
                                  <Building className="h-7 w-7 md:h-8 md:w-8 text-primary" />
                                </div>
                              </div>
                              <div className="flex-1 space-y-5 md:space-y-6">
                                {/* Brand Info */}
                                <div className="flex items-center gap-3 md:gap-4">
                                  <h3 className="font-bold text-xl md:text-2xl text-foreground">
                                    {request.business_profile?.company_name || 'Unknown Brand'}
                                  </h3>
                                  <Badge className={getStatusColor(request.status)}>
                                    {getStatusIcon(request.status)}
                                    <span className="ml-1 capitalize">{request.status}</span>
                                  </Badge>
                                </div>
                                {request.business_profile?.company_description && (
                                  <p className="text-base text-muted-foreground">
                                    {request.business_profile.company_description}
                                  </p>
                                )}
                                {request.business_profile?.website && (
                                  <a 
                                    href={request.business_profile.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                                  >
                                    <Globe className="h-4 w-4" />
                                    <span>Visit Website</span>
                                    <ExternalLink className="h-4 w-4" />
                                  </a>
                                )}

                                {/* Message Content */}
                                <div className="bg-muted/70 p-4 md:p-6 rounded-lg border border-muted-200">
                                  <h4 className="font-semibold mb-2 text-foreground">Message:</h4>
                                  <p className="text-base text-foreground whitespace-pre-wrap">
                                    {request.message_content || 'No message provided'}
                                  </p>
                                </div>

                                {/* Notes */}
                                {request.notes && (
                                  <div className="bg-blue-50/80 p-4 rounded-lg border border-blue-100">
                                    <h4 className="font-semibold mb-2 text-blue-900">Notes:</h4>
                                    <p className="text-base text-blue-900 whitespace-pre-wrap">
                                      {request.notes}
                                    </p>
                                  </div>
                                )}

                                {/* Metadata */}
                                <div className="flex flex-wrap items-center gap-4 md:gap-6 text-xs md:text-sm text-muted-foreground">
                                  <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    <span>
                                      Received {format(parseISO(request.created_at), 'MMM d, yyyy')}
                                    </span>
                                  </div>
                                  {request.contacted_at && (
                                    <div className="flex items-center gap-2">
                                      <Clock className="h-4 w-4" />
                                      <span>
                                        Contacted {format(parseISO(request.contacted_at), 'MMM d, yyyy')}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {/* Action Buttons */}
                                {request.status === 'sent' && (
                                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t mt-4">
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button 
                                          variant="default"
                                          onClick={() => setSelectedRequest(request)}
                                          className="bg-gradient-to-r from-blue-500 to-blue-700 text-white shadow-md hover:from-blue-600 hover:to-blue-800"
                                        >
                                          <Check className="h-4 w-4 mr-2" />
                                          Accept
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent className="sm:max-w-md">
                                        <DialogHeader>
                                          <DialogTitle>Accept Collaboration Request</DialogTitle>
                                          <DialogDescription>
                                            Send a response to {request.business_profile?.company_name}
                                          </DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4">
                                          <Textarea
                                            placeholder="Add a message to your response (optional)"
                                            value={responseMessage}
                                            onChange={(e) => setResponseMessage(e.target.value)}
                                            rows={3}
                                          />
                                          <div className="flex space-x-2">
                                            <Button
                                              onClick={() => handleResponse(request.id, 'interested')}
                                              disabled={isResponding}
                                              className="flex-1"
                                            >
                                              {isResponding && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                              Accept Request
                                            </Button>
                                          </div>
                                        </div>
                                      </DialogContent>
                                    </Dialog>

                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button 
                                          variant="outline"
                                          onClick={() => setSelectedRequest(request)}
                                        >
                                          <MessageSquare className="h-4 w-4 mr-2" />
                                          Reply
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent className="sm:max-w-md">
                                        <DialogHeader>
                                          <DialogTitle>Reply to Request</DialogTitle>
                                          <DialogDescription>
                                            Send a custom response to {request.business_profile?.company_name}
                                          </DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4">
                                          <Textarea
                                            placeholder="Type your response..."
                                            value={responseMessage}
                                            onChange={(e) => setResponseMessage(e.target.value)}
                                            rows={4}
                                            required
                                          />
                                          <Button
                                            onClick={() => handleResponse(request.id, 'replied')}
                                            disabled={isResponding || !responseMessage.trim()}
                                            className="w-full"
                                          >
                                            {isResponding && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                            Send Reply
                                          </Button>
                                        </div>
                                      </DialogContent>
                                    </Dialog>

                                    <Button 
                                      variant="ghost"
                                      onClick={() => handleResponse(request.id, 'ignored')}
                                      disabled={isResponding}
                                    >
                                      <X className="h-4 w-4 mr-2" />
                                      Decline
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </UserRoleGuard>
  )
}
