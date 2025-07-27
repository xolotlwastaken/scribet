'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Search, Users, MessageCircle, BarChart3 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setIsLoading(false)
      
      // If user is already logged in, redirect to dashboard
      if (session?.user) {
        router.push('/dashboard')
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
      }
    )

    return () => subscription.unsubscribe()
  }, [router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary shadow-blue-glow"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      
      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        {/* Background elements */}
        <div className="absolute inset-0 bg-gradient-slate"></div>
        
        {/* Decorative blue glow elements */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        
        <div className="relative container mx-auto px-4 text-center">
          <h1 className="text-6xl font-bold mb-6 animate-fade-in">
            <span className="gradient-text">Find Perfect Influencers</span>
            <br />
            <span className="text-foreground">for Your SaaS</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto animate-slide-up">
            Discover relevant influencers using AI-powered semantic search. Generate personalized 
            outreach messages and track your influencer relationships—all in one modern platform.
          </p>
          <div className="space-x-4 animate-slide-up">
            <Link href="/auth/register">
              <Button size="lg" className="px-8 bg-primary hover:bg-gradient-end shadow-blue-glow transition-all duration-300 hover:scale-105 hover:shadow-blue-glow-lg">
                Get Started Free
              </Button>
            </Link>
            <Link href="/auth/login">
              <Button variant="outline" size="lg" className="px-8 border-border hover:bg-primary/10 backdrop-blur-sm transition-all duration-300">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-card/30 backdrop-blur-sm">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              <span className="gradient-text">Modern Features</span>
            </h2>
            <p className="text-xl text-muted-foreground">
              Everything you need to find and connect with influencers
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center group">
              <div className="bg-primary rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-blue-glow group-hover:shadow-blue-glow-lg transition-all duration-300 group-hover:scale-110">
                <Search className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">Semantic Search</h3>
              <p className="text-muted-foreground">
                Find influencers using natural language descriptions of your product and target audience.
              </p>
            </div>

            <div className="text-center group">
              <div className="bg-primary rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-blue-glow group-hover:shadow-blue-glow-lg transition-all duration-300 group-hover:scale-110">
                <Users className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">AI Matching</h3>
              <p className="text-muted-foreground">
                Get AI-generated explanations for why each influencer is a good match for your product.
              </p>
            </div>

            <div className="text-center group">
              <div className="bg-primary rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-blue-glow group-hover:shadow-blue-glow-lg transition-all duration-300 group-hover:scale-110">
                <MessageCircle className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">Smart Outreach</h3>
              <p className="text-muted-foreground">
                Generate personalized outreach messages using AI that understands your product and their content.
              </p>
            </div>

            <div className="text-center group">
              <div className="bg-primary rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-blue-glow group-hover:shadow-blue-glow-lg transition-all duration-300 group-hover:scale-110">
                <BarChart3 className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">CRM Tracking</h3>
              <p className="text-muted-foreground">
                Track your outreach efforts and manage influencer relationships in one place.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-modern"></div>
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/4 left-1/3 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-white/5 rounded-full blur-3xl"></div>
        </div>
        <div className="relative container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to find your perfect influencers?
          </h2>
          <p className="text-xl text-white/80 mb-8">
            Join innovative SaaS founders who are already growing with influencer partnerships
          </p>
          <Link href="/auth/register">
            <Button size="lg" variant="secondary" className="px-8 bg-white text-primary hover:bg-white/90 shadow-modern transition-all duration-300 hover:scale-105">
              Start Finding Influencers
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-muted-foreground">&copy; 2025 InfluencerFinder. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
