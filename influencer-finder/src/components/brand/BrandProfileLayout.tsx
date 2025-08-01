'use client'

import { ReactNode } from 'react'
import { Header } from '@/components/layout/Header'
import { BrandProfileSidebar } from '@/components/brand/BrandProfileSidebar'
import { User } from '@supabase/supabase-js'

interface BrandProfileLayoutProps {
  children: ReactNode
  profileId: string
  profileName: string
  user: User | null
}

export function BrandProfileLayout({
  children,
  profileId,
  profileName,
  user
}: BrandProfileLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      <div className="flex h-[calc(100vh-4rem)]">
        <BrandProfileSidebar 
          profileId={profileId} 
          profileName={profileName}
        />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
