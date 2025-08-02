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
              <div key={request.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Building className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">
                        {request.business_profile?.company_name || 'Unknown Brand'}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {request.business_profile?.company_description}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(request.status)}>
                    {request.status === 'sent' ? 'New' : request.status}
                  </Badge>
                </div>
                
                <p className="text-sm text-gray-700 mb-3 line-clamp-2">
                  {request.message_content || 'No message provided'}
                </p>
                
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {format(parseISO(request.created_at), 'MMM d, yyyy')}
                    </span>
                  </div>
                  {request.status === 'sent' && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push('/dashboard/influencer/requests')}
                      className="h-6 text-xs"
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
      
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Use the new influencer-specific API endpoint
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

  // Handle response to outreach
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
        throw new Error(errorData.error || 'Failed to respond to outreach')
      }

      // Update the local state
      setOutreachRequests(prev => 
        prev.map(req => 
          req.id === requestId 
            ? { ...req, status, updated_at: new Date().toISOString() }
            : req
        )
      )

      setSelectedRequest(null)
      setResponseMessage('')
    } catch (err) {
      console.error('Failed to respond to outreach:', err)
      setError(err instanceof Error ? err.message : 'Failed to respond to outreach')
    } finally {
      setIsResponding(false)
    }
  }

  useEffect(() => {
    fetchOutreachRequests()
  }, [])

  // Get status badge color and text
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">New</Badge>
      case 'replied':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Replied</Badge>
      case 'interested':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Interested</Badge>
      case 'ignored':
        return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Declined</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  // Extract collaboration details from notes
  const extractCollaborationDetails = (notes: string | null) => {
    if (!notes) return null
    
    const lines = notes.split('\n')
    const details: Record<string, string> = {}
    
    lines.forEach(line => {
      if (line.startsWith('Collaboration Type:')) {
        details.type = line.replace('Collaboration Type:', '').trim()
      }
      if (line.startsWith('Proposed Rate:')) {
        details.rate = line.replace('Proposed Rate:', '').trim()
      }
      if (line.startsWith('Subject:')) {
        details.subject = line.replace('Subject:', '').trim()
      }
    })
    
    return details
  }

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Collaboration Requests
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="ml-2">Loading requests...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Collaboration Requests
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center p-8">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={fetchOutreachRequests} variant="outline">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const pendingRequests = outreachRequests.filter(req => req.status === 'sent')
  const pastRequests = outreachRequests.filter(req => req.status !== 'sent')

  return (
    <div className={className}>
      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              New Collaboration Requests
              <Badge variant="destructive" className="ml-2">
                {pendingRequests.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pendingRequests.map((request) => {
                const details = extractCollaborationDetails(request.notes)
                return (
                  <Card key={request.id} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <User className="w-4 h-4" />
                            <span className="font-medium">
                              {(request as any).business_profile?.company_name || 'Brand Collaboration Request'}
                            </span>
                            {getStatusBadge(request.status)}
                          </div>
                          
                          {details?.subject && (
                            <h4 className="font-medium mb-2">{details.subject}</h4>
                          )}

                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(parseISO(request.created_at), 'MMM d, yyyy')}
                            </div>
                            {details?.type && (
                              <div className="flex items-center gap-1">
                                <MessageSquare className="w-3 h-3" />
                                {details.type.replace('_', ' ')}
                              </div>
                            )}
                            {details?.rate && (
                              <div className="flex items-center gap-1">
                                <DollarSign className="w-3 h-3" />
                                {details.rate}
                              </div>
                            )}
                          </div>

                          {request.message_content && (
                            <p className="text-sm text-muted-foreground line-clamp-3 mb-3">
                              {request.message_content}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2 mt-4">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedRequest(request)}
                            >
                              <MessageSquare className="w-4 h-4 mr-2" />
                              View & Respond
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Collaboration Request</DialogTitle>
                              <DialogDescription>
                                Review the details and respond to this collaboration request.
                              </DialogDescription>
                            </DialogHeader>

                            {selectedRequest && (
                              <div className="space-y-4">
                                {/* Brand Info */}
                                <Card>
                                  <CardContent className="p-4">
                                    <div className="space-y-2">
                                      <h4 className="font-medium">From Brand</h4>
                                      <div className="text-sm text-muted-foreground">
                                        <p className="font-medium">
                                          {(selectedRequest as any).business_profile?.company_name || 'Unknown Brand'}
                                        </p>
                                        {(selectedRequest as any).business_profile?.company_description && (
                                          <p className="mt-1">
                                            {(selectedRequest as any).business_profile.company_description}
                                          </p>
                                        )}
                                        {(selectedRequest as any).business_profile?.website && (
                                          <p className="mt-1">
                                            <a 
                                              href={(selectedRequest as any).business_profile.website}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-blue-600 hover:underline"
                                            >
                                              {(selectedRequest as any).business_profile.website}
                                            </a>
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* Request Details */}
                                <Card>
                                  <CardContent className="p-4">
                                    <div className="space-y-3">
                                      {details?.subject && (
                                        <div>
                                          <h4 className="font-medium">Subject</h4>
                                          <p className="text-sm text-muted-foreground">{details.subject}</p>
                                        </div>
                                      )}
                                      
                                      <div>
                                        <h4 className="font-medium">Message</h4>
                                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                          {selectedRequest.message_content}
                                        </p>
                                      </div>

                                      {details?.type && (
                                        <div>
                                          <h4 className="font-medium">Collaboration Type</h4>
                                          <p className="text-sm text-muted-foreground">{details.type.replace('_', ' ')}</p>
                                        </div>
                                      )}

                                      {details?.rate && (
                                        <div>
                                          <h4 className="font-medium">Proposed Rate</h4>
                                          <p className="text-sm text-muted-foreground">{details.rate}</p>
                                        </div>
                                      )}
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* Response Section */}
                                <div>
                                  <h4 className="font-medium mb-2">Your Response (Optional)</h4>
                                  <Textarea
                                    value={responseMessage}
                                    onChange={(e) => setResponseMessage(e.target.value)}
                                    placeholder="Add a personal message with your response..."
                                    rows={4}
                                  />
                                </div>

                                {/* Action Buttons */}
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    onClick={() => handleResponse(selectedRequest.id, 'ignored')}
                                    disabled={isResponding}
                                  >
                                    <X className="w-4 h-4 mr-2" />
                                    Decline
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() => handleResponse(selectedRequest.id, 'replied')}
                                    disabled={isResponding}
                                  >
                                    <MessageSquare className="w-4 h-4 mr-2" />
                                    Need More Info
                                  </Button>
                                  <Button
                                    onClick={() => handleResponse(selectedRequest.id, 'interested')}
                                    disabled={isResponding}
                                  >
                                    {isResponding ? (
                                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    ) : (
                                      <Check className="w-4 h-4 mr-2" />
                                    )}
                                    I'm Interested
                                  </Button>
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResponse(request.id, 'interested')}
                          disabled={isResponding}
                        >
                          <Check className="w-4 h-4 mr-2" />
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResponse(request.id, 'ignored')}
                          disabled={isResponding}
                        >
                          <X className="w-4 h-4 mr-2" />
                          Decline
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Past Requests */}
      {pastRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Past Collaboration Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pastRequests.map((request) => {
                const details = extractCollaborationDetails(request.notes)
                return (
                  <Card key={request.id} className="bg-muted/30">
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium">
                              {details?.subject || 'Collaboration Request'}
                            </span>
                            {getStatusBadge(request.status)}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span>{format(parseISO(request.created_at), 'MMM d, yyyy')}</span>
                            {details?.type && <span>{details.type.replace('_', ' ')}</span>}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {outreachRequests.length === 0 && (
        <Card className={className}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Collaboration Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center p-8">
              <Mail className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No collaboration requests yet</h3>
              <p className="text-muted-foreground">
                Brands will be able to send you collaboration requests that will appear here.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
