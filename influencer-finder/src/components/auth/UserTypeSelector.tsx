'use client'

import { useState } from 'react'
import { UserRole } from '@/types/user'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Megaphone, ArrowRight, Check } from 'lucide-react'

interface UserTypeSelectorProps {
  onSelect: (userType: UserRole) => void
  isLoading?: boolean
  selectedType?: UserRole | null
}

export function UserTypeSelector({ onSelect, isLoading = false, selectedType }: UserTypeSelectorProps) {
  const [hoveredType, setHoveredType] = useState<UserRole | null>(null)

  const userTypes = [
    {
      type: 'brand' as UserRole,
      title: 'I\'m a Brand/Business',
      description: 'Find and collaborate with influencers to promote your products or services',
      icon: Users,
      features: [
        'Search for relevant influencers',
        'AI-powered matching recommendations', 
        'Send collaboration requests',
        'Track outreach campaigns',
        'Manage influencer relationships'
      ],
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      type: 'influencer' as UserRole,
      title: 'I\'m an Influencer',
      description: 'Get discovered by brands and manage collaboration opportunities',
      icon: Megaphone,
      features: [
        'Create your verified profile',
        'Connect social media accounts',
        'Set availability and rates',
        'Receive collaboration requests',
        'Manage brand partnerships'
      ],
      gradient: 'from-purple-500 to-pink-500'
    }
  ]

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">
          Choose Your Account Type
        </h2>
        <p className="text-muted-foreground text-lg">
          Tell us how you plan to use our platform
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {userTypes.map((userType) => {
          const Icon = userType.icon
          const isSelected = selectedType === userType.type
          const isHovered = hoveredType === userType.type

          return (
            <Card 
              key={userType.type}
              className={`relative cursor-pointer transition-all duration-300 border-2 hover:shadow-lg ${
                isSelected 
                  ? 'border-primary shadow-lg ring-2 ring-primary/20' 
                  : 'border-border hover:border-primary/50'
              }`}
              onMouseEnter={() => setHoveredType(userType.type)}
              onMouseLeave={() => setHoveredType(null)}
              onClick={() => onSelect(userType.type)}
            >
              {isSelected && (
                <div className="absolute -top-3 -right-3 z-10">
                  <div className="bg-primary text-primary-foreground rounded-full p-2">
                    <Check className="h-4 w-4" />
                  </div>
                </div>
              )}

              <CardHeader className="pb-4">
                <div className="flex items-center space-x-3 mb-2">
                  <div className={`p-3 rounded-lg bg-gradient-to-r ${userType.gradient}`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{userType.title}</CardTitle>
                  </div>
                </div>
                <p className="text-muted-foreground text-base">
                  {userType.description}
                </p>
              </CardHeader>

              <CardContent className="pt-0">
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                    What you can do:
                  </h4>
                  <ul className="space-y-2">
                    {userType.features.map((feature, index) => (
                      <li key={index} className="flex items-center space-x-2 text-sm">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  <Button 
                    className={`w-full transition-all duration-300 ${
                      isSelected 
                        ? `bg-gradient-to-r ${userType.gradient} hover:opacity-90 text-white border-0` 
                        : 'bg-background hover:bg-muted border border-border'
                    }`}
                    onClick={() => onSelect(userType.type)}
                    disabled={isLoading}
                  >
                    {isLoading && selectedType === userType.type ? (
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
                        <span>Setting up...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <span>Choose {userType.title.split('\'')[2]}</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {selectedType && (
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Selected: <span className="font-semibold text-foreground">
              {userTypes.find(t => t.type === selectedType)?.title}
            </span>
          </p>
        </div>
      )}
    </div>
  )
}
