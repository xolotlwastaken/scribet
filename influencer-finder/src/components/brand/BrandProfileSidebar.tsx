'use client'

import { useRouter, usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { 
  Search, 
  MessageCircle, 
  BarChart3, 
  Settings, 
  Home,
  ChevronLeft,
  MessagesSquare
} from 'lucide-react'

interface BrandProfileSidebarProps {
  profileId: string
  profileName: string
  onBackToProfiles?: () => void
}

export function BrandProfileSidebar({ 
  profileId, 
  profileName, 
  onBackToProfiles 
}: BrandProfileSidebarProps) {
  const router = useRouter()
  const pathname = usePathname()

  const navigationItems = [
    {
      title: 'Overview',
      href: `/dashboard/brand/${profileId}`,
      icon: Home,
      description: 'Profile dashboard and analytics overview'
    },
    {
      title: 'Find Influencers',
      href: `/dashboard/brand/${profileId}/search`,
      icon: Search,
      description: 'Discover and connect with relevant influencers'
    },
    {
      title: 'Outreach & CRM',
      href: `/dashboard/brand/${profileId}/outreach`,
      icon: MessageCircle,
      description: 'Manage your influencer relationships'
    },
    {
      title: 'Chat',
      href: `/dashboard/brand/${profileId}/chat`,
      icon: MessagesSquare,
      description: 'Real-time messaging with influencers'
    },
    {
      title: 'Analytics',
      href: `/dashboard/brand/${profileId}/analytics`,
      icon: BarChart3,
      description: 'Monitor campaign performance and metrics'
    },
    {
      title: 'Settings',
      href: `/dashboard/brand/${profileId}/settings`,
      icon: Settings,
      description: 'Edit profile and campaign settings'
    }
  ]

  const handleNavigation = (href: string) => {
    router.push(href)
  }

  const handleBackToProfiles = () => {
    if (onBackToProfiles) {
      onBackToProfiles()
    } else {
      router.push('/dashboard/brand')
    }
  }

  return (
    <div className="w-64 bg-card border-r border-border h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBackToProfiles}
          className="mb-4 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="mr-2 h-4 w-4" />
          All Profiles
        </Button>
        <div>
          <h2 className="font-semibold text-foreground truncate" title={profileName}>
            {profileName}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">Business Profile</p>
        </div>
      </div>

      {/* Navigation Items */}
      <div className="flex-1 p-4 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          
          return (
            <Button
              key={item.href}
              variant={isActive ? "secondary" : "ghost"}
              className={cn(
                "w-full justify-start h-auto p-3 text-left",
                isActive && "bg-primary/10 text-primary border-primary/20"
              )}
              onClick={() => handleNavigation(item.href)}
            >
              <div className="flex items-start space-x-3">
                <Icon className={cn(
                  "h-5 w-5 mt-0.5 flex-shrink-0",
                  isActive ? "text-primary" : "text-muted-foreground"
                )} />
                <div className="flex-1 min-w-0">
                  <div className={cn(
                    "font-medium text-sm",
                    isActive ? "text-primary" : "text-foreground"
                  )}>
                    {item.title}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {item.description}
                  </div>
                </div>
              </div>
            </Button>
          )
        })}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground text-center">
          Profile ID: {profileId.slice(0, 8)}...
        </div>
      </div>
    </div>
  )
}
