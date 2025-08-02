'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { 
  Mail, 
  RefreshCw, 
  Loader2, 
  AlertCircle, 
  CheckCircle 
} from 'lucide-react'

export function OutreachTestPanel() {
  const [user, setUser] = useState<User | null>(null)
  const [outreachData, setOutreachData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<{
    apiConnected: boolean
    userAuthenticated: boolean
    outreachCount: number
    lastFetch: string | null
  }>({
    apiConnected: false,
    userAuthenticated: false,
    outreachCount: 0,
    lastFetch: null
  })

  useEffect(() => {
    const supabase = createClient()
    
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      setTestResults(prev => ({
        ...prev,
        userAuthenticated: !!user
      }))
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
        setTestResults(prev => ({
          ...prev,
          userAuthenticated: !!session?.user
        }))
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const testOutreachAPI = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch('/api/outreach/influencer', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'API request failed')
      }

      const data = await response.json()
      setOutreachData(data.outreach || [])
      
      setTestResults(prev => ({
        ...prev,
        apiConnected: true,
        outreachCount: data.outreach?.length || 0,
        lastFetch: new Date().toLocaleTimeString()
      }))
      
    } catch (err) {
      console.error('API test failed:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
      setTestResults(prev => ({
        ...prev,
        apiConnected: false
      }))
    } finally {
      setIsLoading(false)
    }
  }

  const renderStatusIcon = (status: boolean) => {
    return status ? (
      <CheckCircle className="w-4 h-4 text-green-600" />
    ) : (
      <AlertCircle className="w-4 h-4 text-red-600" />
    )
  }

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="w-5 h-5" />
          Influencer Outreach Test Panel
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* System Status */}
        <div>
          <h3 className="font-medium mb-3">System Status</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <span>User Authentication</span>
              <div className="flex items-center gap-2">
                {renderStatusIcon(testResults.userAuthenticated)}
                <span className="text-sm">
                  {testResults.userAuthenticated ? 'Connected' : 'Not Connected'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <span>API Connection</span>
              <div className="flex items-center gap-2">
                {renderStatusIcon(testResults.apiConnected)}
                <span className="text-sm">
                  {testResults.apiConnected ? 'Working' : 'Not Tested'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Test Controls */}
        <div>
          <h3 className="font-medium mb-3">Test Controls</h3>
          <div className="flex gap-3">
            <Button
              onClick={testOutreachAPI}
              disabled={isLoading || !user}
              variant="outline"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Test Outreach API
            </Button>
          </div>
          {testResults.lastFetch && (
            <p className="text-sm text-muted-foreground mt-2">
              Last test: {testResults.lastFetch}
            </p>
          )}
        </div>

        {/* User Info */}
        {user && (
          <div>
            <h3 className="font-medium mb-3">Current User</h3>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm">
                <strong>Email:</strong> {user.email}
              </p>
              <p className="text-sm">
                <strong>User ID:</strong> {user.id}
              </p>
              <p className="text-sm">
                <strong>Role:</strong> {user.user_metadata?.user_type || 'Not set'}
              </p>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-200">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Results */}
        <div>
          <h3 className="font-medium mb-3">
            Test Results 
            <Badge variant="secondary" className="ml-2">
              {testResults.outreachCount} records found
            </Badge>
          </h3>
          
          {outreachData.length > 0 ? (
            <div className="space-y-3">
              {outreachData.map((record, index) => (
                <div key={record.id || index} className="p-3 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">
                      {record.business_profile?.company_name || 'Unknown Brand'}
                    </span>
                    <Badge variant="outline">{record.status}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    To: {record.influencer?.display_name || record.influencer?.username}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Created: {new Date(record.created_at).toLocaleDateString()}
                  </p>
                  {record.message_content && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                      {record.message_content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : testResults.apiConnected ? (
            <div className="p-8 text-center text-muted-foreground">
              <Mail className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No outreach records found for this user.</p>
              <p className="text-sm mt-2">
                This could mean either no outreach has been sent to influencers matching your profile,
                or the username matching logic needs adjustment.
              </p>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <p>Click "Test Outreach API" to check for outreach requests.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
