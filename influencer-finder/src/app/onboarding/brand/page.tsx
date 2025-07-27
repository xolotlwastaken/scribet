'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { 
  CheckCircle, 
  ArrowRight, 
  Building, 
  Target, 
  Star,
  Loader2
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

interface OnboardingStep {
  id: string
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  isCompleted: boolean
  isActive: boolean
}

interface BrandProfile {
  company_name: string
  company_description: string
  industry: string
  website: string
  target_audience: string
  collaboration_budget: string
  preferred_niches: string[]
}

export default function BrandOnboardingPage() {
  const { user, loading, error } = useAuth()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [profile, setProfile] = useState<BrandProfile>({
    company_name: '',
    company_description: '',
    industry: '',
    website: '',
    target_audience: '',
    collaboration_budget: '',
    preferred_niches: []
  })

  // Define onboarding steps
  const [steps, setSteps] = useState<OnboardingStep[]>([
    {
      id: 'welcome',
      title: 'Welcome',
      description: 'Get started as a brand',
      icon: Building,
      isCompleted: false,
      isActive: true
    },
    {
      id: 'company',
      title: 'Company Info',
      description: 'Tell us about your company',
      icon: Target,
      isCompleted: false,
      isActive: false
    },
    {
      id: 'complete',
      title: 'Complete Setup',
      description: 'Finish your brand profile',
      icon: Star,
      isCompleted: false,
      isActive: false
    }
  ])

  // Common niches for selection
  const availableNiches = [
    'Fashion', 'Beauty', 'Technology', 'Gaming', 'Fitness', 'Travel', 
    'Food', 'Lifestyle', 'Business', 'Education', 'Entertainment', 'Sports'
  ]

  // Update steps based on current step
  useEffect(() => {
    setSteps(prevSteps => prevSteps.map((step, index) => ({
      ...step,
      isCompleted: index < currentStep,
      isActive: index === currentStep
    })))
  }, [currentStep])

  const handleNicheToggle = (niche: string) => {
    setProfile(prev => ({
      ...prev,
      preferred_niches: prev.preferred_niches.includes(niche)
        ? prev.preferred_niches.filter(n => n !== niche)
        : [...prev.preferred_niches, niche]
    }))
  }

  const handleCompleteOnboarding = async () => {
    setIsLoading(true)
    try {
      // Save brand profile and mark onboarding as complete
      const response = await fetch('/api/auth/complete-brand-onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          onboarding_complete: true,
          brand_profile: profile
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to complete onboarding')
      }

      // Wait a moment for the auth state to update, then redirect
      setTimeout(() => {
        // Force a hard redirect to bypass router cache
        window.location.href = '/dashboard/brand'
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

  const canProceedToNext = () => {
    if (currentStep === 1) {
      return profile.company_name && profile.industry && profile.target_audience
    }
    return true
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
        <div className="text-center text-destructive">
          <p>Authentication error: {error}</p>
          <Button onClick={() => router.push('/auth/login')} className="mt-4">
            Return to Login
          </Button>
        </div>
      </div>
    )
  }

  if (!user) {
    router.push('/auth/login')
    return null
  }

  const progressValue = ((currentStep + 1) / steps.length) * 100

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Progress Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-4">Brand Setup</h1>
            <Progress value={progressValue} className="mb-4" />
            <div className="flex justify-between">
              {steps.map((step, index) => (
                <div key={step.id} className="flex items-center">
                  <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                    ${step.isCompleted 
                      ? 'bg-green-600 text-white' 
                      : step.isActive 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-muted text-muted-foreground'
                    }
                  `}>
                    {step.isCompleted ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <span className={`ml-2 text-sm ${
                    step.isActive ? 'text-foreground font-medium' : 'text-muted-foreground'
                  }`}>
                    {step.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Step Content */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-foreground">
                {(() => {
                  const IconComponent = steps[currentStep].icon
                  return <IconComponent className="w-5 h-5" />
                })()}
                {steps[currentStep].title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {currentStep === 0 && (
                <div className="text-center space-y-4">
                  <Building className="w-16 h-16 mx-auto text-primary" />
                  <div>
                    <h2 className="text-xl font-semibold text-foreground mb-2">
                      Welcome to Our Influencer Platform!
                    </h2>
                    <p className="text-muted-foreground">
                      Let's set up your brand profile so you can find and collaborate with the perfect influencers for your campaigns.
                    </p>
                  </div>
                  <Button onClick={nextStep} className="mt-6">
                    Get Started <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              )}

              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold text-foreground mb-4">Company Information</h2>
                    <p className="text-muted-foreground mb-6">
                      Tell us about your company so influencers can better understand your brand.
                    </p>
                  </div>

                  <div className="grid gap-4">
                    <div>
                      <Label htmlFor="company_name">Company Name *</Label>
                      <Input
                        id="company_name"
                        value={profile.company_name}
                        onChange={(e) => setProfile(prev => ({ ...prev, company_name: e.target.value }))}
                        placeholder="Your company name"
                        className="bg-background"
                      />
                    </div>

                    <div>
                      <Label htmlFor="industry">Industry *</Label>
                      <Input
                        id="industry"
                        value={profile.industry}
                        onChange={(e) => setProfile(prev => ({ ...prev, industry: e.target.value }))}
                        placeholder="e.g., Fashion, Technology, Food & Beverage"
                        className="bg-background"
                      />
                    </div>

                    <div>
                      <Label htmlFor="website">Company Website</Label>
                      <Input
                        id="website"
                        type="url"
                        value={profile.website}
                        onChange={(e) => setProfile(prev => ({ ...prev, website: e.target.value }))}
                        placeholder="https://yourcompany.com"
                        className="bg-background"
                      />
                    </div>

                    <div>
                      <Label htmlFor="company_description">Company Description</Label>
                      <Textarea
                        id="company_description"
                        value={profile.company_description}
                        onChange={(e) => setProfile(prev => ({ ...prev, company_description: e.target.value }))}
                        placeholder="Brief description of your company and what you do"
                        className="bg-background"
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="target_audience">Target Audience *</Label>
                      <Textarea
                        id="target_audience"
                        value={profile.target_audience}
                        onChange={(e) => setProfile(prev => ({ ...prev, target_audience: e.target.value }))}
                        placeholder="Describe your target audience (age, interests, demographics, etc.)"
                        className="bg-background"
                        rows={2}
                      />
                    </div>

                    <div>
                      <Label htmlFor="collaboration_budget">Collaboration Budget Range</Label>
                      <Input
                        id="collaboration_budget"
                        value={profile.collaboration_budget}
                        onChange={(e) => setProfile(prev => ({ ...prev, collaboration_budget: e.target.value }))}
                        placeholder="e.g., $500-$2000 per campaign"
                        className="bg-background"
                      />
                    </div>

                    <div>
                      <Label>Preferred Influencer Niches</Label>
                      <p className="text-sm text-muted-foreground mb-3">
                        Select the types of influencers you're most interested in working with
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {availableNiches.map((niche) => (
                          <button
                            key={niche}
                            type="button"
                            onClick={() => handleNicheToggle(niche)}
                            className={`
                              px-3 py-2 text-sm rounded-md border transition-colors
                              ${profile.preferred_niches.includes(niche)
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background text-foreground border-border hover:bg-muted'
                              }
                            `}
                          >
                            {niche}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Button 
                    onClick={nextStep} 
                    disabled={!canProceedToNext()}
                    className="w-full"
                  >
                    Continue <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              )}

              {currentStep === 2 && (
                <div className="text-center space-y-6">
                  <Star className="w-16 h-16 mx-auto text-primary" />
                  <div>
                    <h2 className="text-xl font-semibold text-foreground mb-2">
                      Ready to Find Influencers!
                    </h2>
                    <p className="text-muted-foreground">
                      Your brand profile is complete. You can now start searching for influencers and sending collaboration requests.
                    </p>
                  </div>

                  <div className="bg-muted/50 rounded-lg p-4 text-left">
                    <h3 className="font-semibold text-foreground mb-2">Profile Summary:</h3>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p><span className="font-medium">Company:</span> {profile.company_name}</p>
                      <p><span className="font-medium">Industry:</span> {profile.industry}</p>
                      {profile.preferred_niches.length > 0 && (
                        <p><span className="font-medium">Interested in:</span> {profile.preferred_niches.join(', ')}</p>
                      )}
                    </div>
                  </div>

                  <Button 
                    onClick={handleCompleteOnboarding} 
                    disabled={isLoading}
                    className="w-full"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Completing Setup...
                      </>
                    ) : (
                      <>
                        Complete Setup <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
