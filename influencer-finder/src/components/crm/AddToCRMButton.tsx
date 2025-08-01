'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { InfluencerSearchResult } from '@/types/influencer'
import { useCRMData } from '@/hooks/useCRMData'
import { UserPlus, Check, Loader2 } from 'lucide-react'

interface AddToCRMButtonProps {
  influencer: InfluencerSearchResult
  businessProfileId?: string
  size?: 'sm' | 'default' | 'lg'
  variant?: 'default' | 'outline' | 'secondary'
  className?: string
}

export function AddToCRMButton({ 
  influencer, 
  businessProfileId,
  size = 'sm', 
  variant = 'outline',
  className = ''
}: AddToCRMButtonProps) {
  const { addToCRM, isInCRM } = useCRMData(businessProfileId)
  const [isAdding, setIsAdding] = useState(false)
  
  const isAlreadyInCRM = isInCRM(influencer.id)

  const handleAddToCRM = async () => {
    if (isAlreadyInCRM || isAdding) return

    setIsAdding(true)
    try {
      await addToCRM(influencer.id, influencer, `Found via search with ${Math.round(influencer.similarity * 100)}% match`)
    } catch (error) {
      console.error('Failed to add to CRM:', error)
    } finally {
      setIsAdding(false)
    }
  }

  if (isAlreadyInCRM) {
    return (
      <Button
        size={size}
        variant="secondary"
        disabled
        className={className}
      >
        <Check className="mr-1 h-4 w-4" />
        In CRM
      </Button>
    )
  }

  return (
    <Button
      size={size}
      variant={variant}
      onClick={handleAddToCRM}
      disabled={isAdding}
      className={className}
    >
      {isAdding ? (
        <Loader2 className="mr-1 h-4 w-4 animate-spin" />
      ) : (
        <UserPlus className="mr-1 h-4 w-4" />
      )}
      {isAdding ? 'Adding...' : 'Add to CRM'}
    </Button>
  )
}
