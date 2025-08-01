'use client'

import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { LogOut, Search, BarChart3 } from 'lucide-react'
import Link from 'next/link'

interface HeaderProps {
  user: User | null
  brandName?: string
  onBrandClick?: () => void
}

export function Header({ user, brandName, onBrandClick }: HeaderProps) {
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.href = '/auth/login'
  }

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-lg sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <div className="flex items-center space-x-2">
              <Link 
                href={brandName ? "/dashboard" : "/"} 
                className="text-2xl font-bold gradient-text hover:opacity-80 transition-opacity"
                onClick={onBrandClick}
              >
                InfluencerFinder
              </Link>
              {brandName && (
                <>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-xl font-semibold text-foreground">
                    {brandName}
                  </span>
                </>
              )}
            </div>
            
            {user && (
              <nav className="flex items-center space-x-4">
                <Link
                  href="/dashboard"
                  className="flex items-center space-x-2 text-muted-foreground hover:text-foreground transition-colors duration-200"
                >
                  <Search className="h-4 w-4" />
                  <span>Search</span>
                </Link>
              </nav>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <span className="text-sm text-muted-foreground">
                  {user.email}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  className="border-border hover:bg-accent/50"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </Button>
              </>
            ) : (
              <div className="space-x-2">
                <Link href="/auth/login">
                  <Button variant="outline" size="sm" className="border-border hover:bg-accent/50">
                    Login
                  </Button>
                </Link>
                <Link href="/auth/register">
                  <Button size="sm" className="bg-primary hover:bg-gradient-end shadow-blue-glow transition-all duration-300">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
