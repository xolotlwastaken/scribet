'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { InfluencerSearchResult } from '@/types/influencer'
import { formatNumber } from '@/lib/utils'
import { CheckCircle, Users, MessageCircle } from 'lucide-react'
import Image from 'next/image'
import { AddToCRMButton } from '@/components/crm/AddToCRMButton'
import { OutreachForm } from '@/components/brand/OutreachForm'

interface InfluencerCardProps {
  influencer: InfluencerSearchResult
  onViewDetails: (id: string) => void
  businessProfileId?: string
}

export function InfluencerCard({
  influencer,
  onViewDetails,
  businessProfileId,
}: InfluencerCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-4">
        <div className="flex items-start space-x-4">
          <div className="relative">
            <Image
              src={influencer.profile_image_url || '/default-avatar.png'}
              alt={influencer.display_name || influencer.username}
              width={64}
              height={64}
              className="rounded-full"
            />
            {influencer.verified && (
              <CheckCircle className="absolute -bottom-1 -right-1 h-5 w-5 text-blue-500" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg">
              {influencer.display_name || influencer.username}
            </CardTitle>
            <p className="text-sm text-muted-foreground">@{influencer.username}</p>
            <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center">
                <Users className="mr-1 h-4 w-4" />
                {formatNumber(influencer.follower_count || 0)}
              </div>
              <div className="text-green-600 font-medium">
                {Math.round(influencer.similarity * 100)}% match
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {influencer.bio && (
          <p className="text-sm line-clamp-3">{influencer.bio}</p>
        )}
        
        {influencer.topics && influencer.topics.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {influencer.topics.slice(0, 3).map((topic) => (
              <Badge key={topic} variant="secondary" className="text-xs">
                {topic}
              </Badge>
            ))}
            {influencer.topics.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{influencer.topics.length - 3} more
              </Badge>
            )}
          </div>
        )}
        
        {influencer.matchReason && (
          <div className="bg-blue-50 p-3 rounded-md">
            <p className="text-sm text-blue-800">{influencer.matchReason}</p>
          </div>
        )}
        
        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewDetails(influencer.id)}
            className="flex-1"
          >
            View Details
          </Button>
          <AddToCRMButton
            influencer={influencer}
            businessProfileId={businessProfileId}
            size="sm"
            className="flex-1"
          />
        </div>
        
        <div className="flex space-x-2 mt-2">
          <OutreachForm
            influencer={influencer}
            businessProfileId={businessProfileId}
            onSuccess={() => {
              // Success is now handled by the OutreachForm's toast system
              // No need for additional alert here
            }}
            trigger={
              <Button size="sm" className="flex-1">
                <MessageCircle className="mr-1 h-4 w-4" />
                Start Outreach
              </Button>
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}
