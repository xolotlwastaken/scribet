'use client'

import { useRouter, usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { 
  Search, 
  MessageCircle, 
  BarChart3, 
  Settings, 
  ChevronLeft,
  MessagesSquare
} from 'lucide-react'

interface BrandProfileNavigationProps {
  profileId: string
  profileName: string
}

export function BrandProfileNavigation({ 
  profileId, 
  profileName 
}: BrandProfileNavigationProps) {
  const router = useRouter()
  const pathname = usePathname()

  const navigationItems = [
    {
      title: 'Find Influencers',
      href: `/dashboard/brand/${profileId}/search`,
      icon: Search
    },
    {
      title: 'Outreach & CRM',
      href: `/dashboard/brand/${profileId}/outreach`,
      icon: MessageCircle
    },
    {
      title: 'Chat',
      href: `/dashboard/brand/${profileId}/chat`,
      icon: MessagesSquare
    },
    {
      title: 'Analytics',
      href: `/dashboard/brand/${profileId}/analytics`,
      icon: BarChart3
    },
    {
      title: 'Settings',
      href: `/dashboard/brand/${profileId}/settings`,
      icon: Settings
    }
  ]

  const handleNavigation = (href: string) => {
    router.push(href)
  }

  const handleBackToProfiles = () => {
    router.push('/dashboard/brand')
  }

  return (
    <div className="mb-8">
      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-4">
        {navigationItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          
          return (
            <Button
              key={item.href}
              variant={isActive ? "default" : "ghost"}
              className={cn(
                "flex items-center space-x-2",
                isActive && "bg-primary text-primary-foreground"
              )}
              onClick={() => handleNavigation(item.href)}
            >
              <Icon className="h-4 w-4" />
              <span>{item.title}</span>
            </Button>
          )
        })}
      </div>
    </div>
  )
}
