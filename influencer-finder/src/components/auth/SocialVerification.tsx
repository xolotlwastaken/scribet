'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Twitter, 
  MessageCircle, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  ExternalLink,
  Users,
  Calendar
} from 'lucide-react'
import { VerificationStatus, VerificationResult } from '@/types/verification'


interface SocialVerificationProps {
  onVerificationComplete: (status: VerificationStatus) => void
  initialStatus?: VerificationStatus
  userId?: string | null
}

export function SocialVerification({ onVerificationComplete, initialStatus, userId }: SocialVerificationProps) {
  const [twitterUsername, setTwitterUsername] = useState('')
  const [redditUsername, setRedditUsername] = useState('')
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    initialStatus || { is_complete: false }
  )
  const [isLoading, setIsLoading] = useState<{twitter: boolean; reddit: boolean}>({
    twitter: false,
    reddit: false
  })
  const [errors, setErrors] = useState<{twitter?: string; reddit?: string}>({})

  const verifyPlatform = async (platform: 'twitter' | 'reddit', username: string) => {
    if (!username.trim()) {
      setErrors(prev => ({ ...prev, [platform]: 'Username is required' }))
      return
    }

    setIsLoading(prev => ({ ...prev, [platform]: true }))
    setErrors(prev => ({ ...prev, [platform]: undefined }))

    try {
      const response = await fetch(`/api/verification/${platform}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Verification failed')
      }


      const verification: VerificationResult = data.verification
      const updatedStatus: VerificationStatus = {
        ...verificationStatus,
        [platform]: verification,
        is_complete: Boolean(
          (platform === 'twitter' ? verification : verificationStatus.twitter) ||
          (platform === 'reddit' ? verification : verificationStatus.reddit)
        )
      }

      setVerificationStatus(updatedStatus)
      onVerificationComplete(updatedStatus)

      // If Reddit verified, trigger scraping/enrichment
      if (platform === 'reddit' && verification?.success && verification.username && userId) {
        await fetch('/api/reddit-scrape', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reddit_username: verification.username, user_id: userId }),
        });
      }

      // Clear the input after successful verification
      if (platform === 'twitter') setTwitterUsername('')
      if (platform === 'reddit') setRedditUsername('')

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Verification failed'
      setErrors(prev => ({ ...prev, [platform]: errorMessage }))
    } finally {
      setIsLoading(prev => ({ ...prev, [platform]: false }))
    }
  }

  const platformConfigs = [
    {
      platform: 'twitter' as const,
      name: 'X (Twitter)',
      icon: Twitter,
      color: 'bg-blue-500',
      username: twitterUsername,
      setUsername: setTwitterUsername,
      placeholder: 'Enter your Twitter username',
      verification: verificationStatus.twitter
    },
    {
      platform: 'reddit' as const,
      name: 'Reddit',
      icon: MessageCircle,
      color: 'bg-orange-500',
      username: redditUsername,
      setUsername: setRedditUsername,
      placeholder: 'Enter your Reddit username',
      verification: verificationStatus.reddit
    }
  ]

  return (
    <div className="w-full max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold text-foreground">
          Verify Your Social Media Accounts
        </h2>
        <p className="text-muted-foreground text-lg">
          Connect at least one social media profile to build trust with potential collaborators
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {platformConfigs.map((config) => {
          const Icon = config.icon
          const isVerified = config.verification?.success
          const isCurrentlyLoading = isLoading[config.platform]
          const error = errors[config.platform]

          return (
            <Card key={config.platform} className={`transition-all duration-200 ${isVerified ? 'border-green-600 bg-green-900/20 shadow-lg' : 'border-border hover:shadow-md'}`}>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2.5 rounded-lg ${config.color}`}>
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                    <CardTitle className="text-lg">{config.name}</CardTitle>
                  </div>
                  {isVerified ? (
                    <Badge variant="secondary" className="bg-green-900 text-green-100 border-green-700">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-gray-600">
                      Not Verified
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {isVerified && config.verification ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-green-900/30 border border-green-700 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <CheckCircle className="h-5 w-5 text-green-400" />
                        <span className="font-medium text-green-200">
                          @{config.verification.username} verified!
                        </span>
                      </div>
                      
                      {config.verification.verification_data && (
                        <div className="space-y-2 text-sm text-green-300">{config.verification.verification_data.follower_count && (
                            <div className="flex items-center space-x-2">
                              <Users className="h-4 w-4" />
                              <span>{config.verification.verification_data.follower_count.toLocaleString()} followers</span>
                            </div>
                          )}
                          {config.verification.verification_data.verified_badge && (
                            <div className="flex items-center space-x-2">
                              <CheckCircle className="h-4 w-4" />
                              <span>Platform verified account</span>
                            </div>
                          )}
                          <div className="flex items-center space-x-2">
                            <Calendar className="h-4 w-4" />
                            <span>Verified {new Date(config.verification.verification_data.verified_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      )}
                      
                      <a
                        href={config.verification.verification_data.profile_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1 text-sm text-green-400 hover:text-green-300 mt-2"
                      >
                        <span>View Profile</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor={`${config.platform}-username`}>Username</Label>
                      <Input
                        id={`${config.platform}-username`}
                        type="text"
                        placeholder={config.placeholder}
                        value={config.username}
                        onChange={(e) => config.setUsername(e.target.value)}
                        disabled={isCurrentlyLoading}
                        className={error ? 'border-red-300 focus:border-red-500' : ''}
                      />
                      {error && (
                        <div className="flex items-center space-x-2 text-sm text-red-600">
                          <AlertCircle className="h-4 w-4" />
                          <span>{error}</span>
                        </div>
                      )}
                    </div>

                    <Button 
                      onClick={() => verifyPlatform(config.platform, config.username)}
                      disabled={!config.username.trim() || isCurrentlyLoading}
                      className="w-full"
                    >
                      {isCurrentlyLoading ? (
                        <div className="flex items-center space-x-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Verifying...</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <Icon className="h-4 w-4" />
                          <span>Verify {config.name}</span>
                        </div>
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {verificationStatus.is_complete && (
        <div className="text-center p-6 bg-green-900/30 border border-green-700 rounded-lg">
          <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-green-200 mb-2">
            Account Verified!
          </h3>
          <p className="text-green-300">
            You've successfully verified at least one social media account. You can now continue to complete your profile.
          </p>
        </div>
      )}

      <div className="text-center text-sm text-muted-foreground space-y-2">
        <p className="font-medium">
          Verify at least one social media account to continue
        </p>
        <p>
          We'll use this information to verify your identity and help brands find you.
          Your account details are kept secure and private.
        </p>
      </div>
    </div>
  )
}
