'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { 
  CheckCircle, 
  ArrowRight, 
  User, 
  Shield, 
  Star,
  Loader2
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { SocialVerification } from '@/components/auth/SocialVerification'
import { VerificationStatus } from '@/types/verification'

interface OnboardingStep {
  id: string
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  isCompleted: boolean
  isActive: boolean
}

export default function InfluencerOnboardingPage() {
  const { user, loading, error } = useAuth()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>({ is_complete: false })
  const [isLoading, setIsLoading] = useState(false)

  // Define onboarding steps
  const [steps, setSteps] = useState<OnboardingStep[]>([
    {
      id: 'welcome',
      title: 'Welcome',
      description: 'Get started as an influencer',
      icon: User,
      isCompleted: false,
      isActive: true
    },
    {
      id: 'verification',
      title: 'Social Verification',
      description: 'Verify your social media accounts',
      icon: Shield,
      isCompleted: false,
      isActive: false
    },
    {
      id: 'complete',
      title: 'Complete Setup',
      description: 'Finish your profile setup',
      icon: Star,
      isCompleted: false,
      isActive: false
    }
  ])

  // Load existing verification status on mount
  useEffect(() => {
    const loadVerificationStatus = async () => {
      if (!user) return

      try {
        const userMetadata = user.user_metadata || {}
        const status: VerificationStatus = {
          is_complete: userMetadata.verification_complete || false,
          twitter: userMetadata.twitter_verification,
          reddit: userMetadata.reddit_verification
        }
        setVerificationStatus(status)

        // Update steps based on verification status
        if (status.is_complete) {
          setCurrentStep(2) // Move to complete step
        } else if (status.twitter || status.reddit) {
          setCurrentStep(1) // Stay on verification step
        }
      } catch (error) {
        console.error('Error loading verification status:', error)
      }
    }

    loadVerificationStatus()
  }, [user])

  // Update steps when verification status changes
  useEffect(() => {
    setSteps(prevSteps => prevSteps.map((step, index) => ({
      ...step,
      isCompleted: index < currentStep || (index === 1 && verificationStatus.is_complete),
      isActive: index === currentStep
    })))
  }, [currentStep, verificationStatus.is_complete])

  const handleVerificationComplete = (status: VerificationStatus) => {
    setVerificationStatus(status)
    if (status.is_complete) {
      setCurrentStep(2)
    }
  }

  const handleCompleteOnboarding = async () => {
    setIsLoading(true)
    try {
      // Mark onboarding as complete in user metadata
      const response = await fetch('/api/auth/complete-onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          onboarding_complete: true,
          verification_status: verificationStatus 
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to complete onboarding')
      }

      // Wait a moment for the auth state to update, then redirect
      setTimeout(() => {
        // Force a hard redirect to bypass router cache
        window.location.href = '/dashboard/influencer'
      }, 1000)
    } catch (error) {
      console.error('Error completing onboarding:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="mt-4 text-muted-foreground">Loading your account...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-red-500 mb-4">Authentication error: {error}</p>
          <Button onClick={() => router.push('/auth/login')}>
            Back to Login
          </Button>
        </div>
      </div>
    )
  }

  if (!user) {
    // Add a small delay before redirecting to avoid flashing
    setTimeout(() => {
      router.push('/auth/login')
    }, 100)
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="mt-4 text-muted-foreground">Redirecting to login...</p>
        </div>
      </div>
    )
  }

  const progress = ((currentStep + 1) / steps.length) * 100

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Welcome to the Influencer Network
          </h1>
          <p className="text-xl text-muted-foreground">
            Let's get you set up to start collaborating with brands
          </p>
        </div>

        {/* Progress Bar */}
        <div className="max-w-3xl mx-auto mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => {
              const Icon = step.icon
              return (
                <div key={step.id} className="flex flex-col items-center">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-colors ${
                    step.isCompleted 
                      ? 'bg-green-500 border-green-500 text-white' 
                      : step.isActive 
                        ? 'bg-blue-500 border-blue-500 text-white' 
                        : 'bg-white border-gray-300 text-gray-400'
                  }`}>
                    {step.isCompleted ? (
                      <CheckCircle className="h-6 w-6" />
                    ) : (
                      <Icon className="h-6 w-6" />
                    )}
                  </div>
                  <span className={`text-sm mt-2 ${step.isActive ? 'font-semibold' : ''}`}>
                    {step.title}
                  </span>
                </div>
              )
            })}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Step Content */}
        <div className="max-w-5xl mx-auto">
          {currentStep === 0 && (
            <Card className="text-center max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="text-2xl">Welcome, {user.email}!</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-lg text-muted-foreground">
                  You're just a few steps away from joining our influencer network and 
                  connecting with brands that align with your content and values.
                </div>
                
                <div className="grid md:grid-cols-3 gap-6 my-8">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                      <Shield className="h-8 w-8 text-blue-600" />
                    </div>
                    <h3 className="font-semibold">Verify Your Accounts</h3>
                    <p className="text-sm text-muted-foreground">
                      Connect at least one social media account to build trust
                    </p>
                  </div>
                  
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                      <User className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="font-semibold">Complete Your Profile</h3>
                    <p className="text-sm text-muted-foreground">
                      Tell brands about your niche and interests
                    </p>
                  </div>
                  
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                      <Star className="h-8 w-8 text-purple-600" />
                    </div>
                    <h3 className="font-semibold">Start Collaborating</h3>
                    <p className="text-sm text-muted-foreground">
                      Receive and manage collaboration requests
                    </p>
                  </div>
                </div>

                <Button onClick={nextStep} size="lg" className="w-full md:w-auto">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}

          {currentStep === 1 && (
            <SocialVerification 
              onVerificationComplete={handleVerificationComplete}
              initialStatus={verificationStatus}
              userId={user?.id}
            />
          )}

          {currentStep === 2 && (
            <Card className="text-center max-w-4xl mx-auto">
              <CardHeader>
                <CardTitle className="text-2xl">You're All Set!</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex justify-center mb-6">
                  <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="h-12 w-12 text-green-600" />
                  </div>
                </div>

                <div className="text-lg text-muted-foreground mb-6">
                  Congratulations! Your influencer account is now set up and ready to go.
                </div>

                <div className="grid md:grid-cols-2 gap-4 mb-8">
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">✅ Account Verified</h3>
                    <p className="text-sm text-muted-foreground">
                      Your social media account has been verified
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">🎯 Ready for Collaborations</h3>
                    <p className="text-sm text-muted-foreground">
                      Brands can now discover and reach out to you
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <Button 
                    onClick={handleCompleteOnboarding} 
                    size="lg" 
                    className="w-full md:w-auto"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Setting up dashboard...
                      </>
                    ) : (
                      <>
                        Go to Dashboard
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                  
                  <p className="text-sm text-muted-foreground">
                    You can complete your profile details anytime from your dashboard
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Navigation */}
        {currentStep > 0 && currentStep < steps.length - 1 && (
          <div className="flex justify-center mt-8">
            <Button 
              variant="outline" 
              onClick={() => setCurrentStep(currentStep - 1)}
              className="mr-4"
            >
              Back
            </Button>
            <Button 
              onClick={nextStep}
              disabled={currentStep === 1 && !verificationStatus.is_complete}
            >
              Continue
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
