'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setMessage(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      setIsLoading(false)
      return
    }

    try {
      // Sign up user without user_type - they'll choose this during onboarding
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            // Don't set user_type yet - will be set during onboarding
            verified_accounts: [],
            registration_completed: false,
            onboarding_complete: false
          }
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      // Check if user is immediately signed in (email confirmation disabled)
      if (signUpData.session) {
        // User is signed in immediately, redirect to onboarding
        console.log('User signed in immediately, redirecting to onboarding')
        router.push('/onboarding')
      } else if (signUpData.user && !signUpData.session) {
        // Email confirmation required
        setMessage('Check your email for the confirmation link! Click the link to continue setting up your account.')
      } else {
        setError('Something went wrong during registration. Please try again.')
      }
    } catch (error) {
      console.error('Registration error:', error)
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  if (step === 'type') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-6xl">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-foreground mb-2">
              <span className="gradient-text">Join Our Platform</span>
            </h1>
            <p className="text-muted-foreground text-lg">
              Create your account and start connecting with the community
            </p>
          </div>

          <UserTypeSelector 
            onSelect={handleUserTypeSelect}
            isLoading={isLoading}
            selectedType={userType}
          />

          <div className="text-center mt-8">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-primary hover:underline font-medium">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep('type')}
              className="p-1"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle className="text-2xl">Create Account</CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            You selected: <span className="font-semibold text-foreground">
              {userType === 'brand' ? 'Brand/Business' : 'Influencer'}
            </span>
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignup} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                minLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isLoading}
                minLength={6}
              />
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-3">
                {error}
              </div>
            )}

            {message && (
              <div className="text-sm text-blue-600 bg-blue-50 border border-blue-200 rounded p-4">
                <div className="font-medium mb-2">📧 Check Your Email</div>
                <div>{message}</div>
                <div className="mt-2 text-xs text-blue-500">
                  Don't see the email? Check your spam folder or{' '}
                  <button 
                    onClick={() => setMessage(null)} 
                    className="underline hover:no-underline"
                  >
                    try again
                  </button>
                </div>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                  <span>Creating account...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <span>Create Account</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-primary hover:underline font-medium">
                Sign in here
              </Link>
            </p>
          </div>

          {userType === 'influencer' && (
            <div className="mt-4 p-3 bg-muted rounded border">
              <p className="text-xs text-muted-foreground">
                <strong>Next steps for influencers:</strong> After email verification, you'll verify your social media accounts and complete your profile.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
