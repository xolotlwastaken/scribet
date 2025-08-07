'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MessageCircle, Users, Settings, BarChart3 } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface QuickActionsCardProps {
  userType: 'brand' | 'influencer'
}

export function QuickActionsCard({ userType }: QuickActionsCardProps) {
  const router = useRouter()

  const actions = userType === 'brand' ? [
    {
      icon: MessageCircle,
      title: 'Messages',
      description: 'Chat with influencers',
      href: '/dashboard/brand/chat',
      color: 'text-blue-500'
    },
    {
      icon: Users,
      title: 'CRM',
      description: 'Manage relationships',
      href: '/dashboard/brand/crm',
      color: 'text-green-500'
    },
    {
      icon: BarChart3,
      title: 'Analytics',
      description: 'Track performance',
      href: '/dashboard/brand/analytics',
      color: 'text-purple-500'
    },
    {
      icon: Settings,
      title: 'Settings',
      description: 'Account settings',
      href: '/dashboard/brand/settings',
      color: 'text-gray-500'
    }
  ] : [
    {
      icon: MessageCircle,
      title: 'Brand Messages',
      description: 'Chat with brands',
      href: '/dashboard/influencer/chat',
      color: 'text-blue-500'
    },
    {
      icon: Users,
      title: 'Collaborations',
      description: 'Manage partnerships',
      href: '/dashboard/influencer/collaborations',
      color: 'text-green-500'
    },
    {
      icon: BarChart3,
      title: 'Analytics',
      description: 'View insights',
      href: '/dashboard/influencer/analytics',
      color: 'text-purple-500'
    },
    {
      icon: Settings,
      title: 'Profile',
      description: 'Update profile',
      href: '/dashboard/influencer/profile',
      color: 'text-gray-500'
    }
  ]

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold text-lg mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-4">
          {actions.map((action) => (
            <Button
              key={action.href}
              variant="outline"
              className="h-auto p-4 flex flex-col items-center space-y-2"
              onClick={() => router.push(action.href)}
            >
              <action.icon className={`w-6 h-6 ${action.color}`} />
              <div className="text-center">
                <div className="font-medium">{action.title}</div>
                <div className="text-xs text-muted-foreground">{action.description}</div>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
