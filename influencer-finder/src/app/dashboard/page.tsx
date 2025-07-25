'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { Header } from '@/components/layout/Header'
import { SearchForm } from '@/components/search/SearchForm'
import { SearchResults } from '@/components/search/SearchResults'
import { useInfluencerSearch } from '@/hooks/useInfluencerSearch'
import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const { results, isLoading: isSearching, search } = useInfluencerSearch()

  useEffect(() => {
    const supabase = createClient()
    
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (!session?.user) {
        router.push('/auth/login')
      }
      setIsLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null)
        if (!session?.user && event !== 'INITIAL_SESSION') {
          router.push('/auth/login')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [router])

  const handleViewDetails = (id: string) => {
    router.push(`/dashboard/influencers/${id}`)
  }

  const handleStartOutreach = (id: string) => {
    router.push(`/dashboard/influencers/${id}?tab=outreach`)
  }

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
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold text-foreground">
              <span className="gradient-text">Find Your Perfect Influencers</span>
            </h1>
            <p className="text-xl text-muted-foreground">
              Describe your product and discover relevant influencers using AI-powered semantic search
            </p>
          </div>

          <SearchForm onSearch={search} isLoading={isSearching} />
          
          {(results.length > 0 || isSearching) && (
            <SearchResults
              results={results}
              isLoading={isSearching}
              onViewDetails={handleViewDetails}
              onStartOutreach={handleStartOutreach}
            />
          )}
        </div>
      </main>
    </div>
  )
}
