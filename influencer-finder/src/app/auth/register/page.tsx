'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [showOtpVerification, setShowOtpVerification] = useState(false)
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
      // Sign up the user with OTP verification
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Remove emailRedirectTo since we're using OTP
          data: {
            // No user_type yet - will be set during onboarding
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

      if (signUpData.user && !signUpData.session) {
        // OTP sent successfully, show verification form
        setMessage('We\'ve sent a 6-digit verification code to your email. Please check your inbox.')
        setShowOtpVerification(true)
      } else if (signUpData.session) {
        // User is signed in immediately (OTP disabled in Supabase settings)
        console.log('User signed in immediately, redirecting to onboarding')
        router.push('/onboarding')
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

  const handleOtpVerification = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsVerifying(true)
    setError(null)

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'signup'
      })

      if (error) {
        setError(error.message)
        return
      }

      if (data.user) {
        // OTP verified successfully, redirect to onboarding
        console.log('OTP verified successfully, redirecting to onboarding')
        router.push('/onboarding')
      }
    } catch (error) {
      console.error('OTP verification error:', error)
      setError('An unexpected error occurred during verification')
    } finally {
      setIsVerifying(false)
    }
  }

  const handleResendOtp = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email
      })

      if (error) {
        setError(error.message)
      } else {
        setMessage('New verification code sent to your email!')
      }
    } catch (error) {
      console.error('Resend OTP error:', error)
      setError('Failed to resend verification code')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {showOtpVerification ? 'Verify Your Email' : 'Create Your Account'}
          </h1>
          <p className="text-muted-foreground">
            {showOtpVerification 
              ? 'Enter the 6-digit code sent to your email'
              : 'Join our platform to connect with influencers and brands'
            }
          </p>
        </div>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-center text-foreground">
              {showOtpVerification ? 'Email Verification' : 'Sign Up'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {message && (
              <div className="mb-4 p-3 bg-green-900/30 border border-green-700 rounded-md">
                <p className="text-green-400 text-sm">{message}</p>
              </div>
            )}
            
            {error && (
              <div className="mb-4 p-3 bg-red-900/30 border border-red-700 rounded-md">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            {!showOtpVerification ? (
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Enter your email"
                    className="bg-background"
                  />
                </div>

                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Create a password"
                    className="bg-background"
                  />
                </div>

                <div>
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Confirm your password"
                    className="bg-background"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isLoading}
                >
                  {isLoading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleOtpVerification} className="space-y-4">
                <div className="text-center mb-4">
                  <p className="text-sm text-muted-foreground">
                    We sent a verification code to <span className="font-medium text-foreground">{email}</span>
                  </p>
                </div>

                <div>
                  <Label htmlFor="otp">Verification Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    required
                    placeholder="Enter 6-digit code"
                    className="bg-background text-center text-2xl font-mono tracking-widest"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isVerifying || otp.length !== 6}
                >
                  {isVerifying ? 'Verifying...' : 'Verify Email'}
                </Button>

                <div className="text-center space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Didn't receive the code?
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleResendOtp}
                    disabled={isLoading}
                    className="text-primary hover:text-primary/80"
                  >
                    {isLoading ? 'Sending...' : 'Resend Code'}
                  </Button>
                </div>
              </form>
            )}

            {!showOtpVerification && (
              <div className="mt-6 text-center">
                <p className="text-muted-foreground text-sm">
                  Already have an account?{' '}
                  <Link href="/auth/login" className="text-primary hover:underline">
                    Sign in
                  </Link>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
