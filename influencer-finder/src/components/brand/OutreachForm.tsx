'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { 
  Send, 
  Mail, 
  Loader2,
  MessageSquare 
} from 'lucide-react'
import { Influencer } from '@/types/influencer'
import { useCRMData } from '@/hooks/useCRMData'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/toast-provider'

interface OutreachFormProps {
  influencer: Influencer
  businessProfileId?: string
  onSuccess?: () => void
  trigger?: React.ReactNode
  className?: string
}

export function OutreachForm({ 
  influencer, 
  businessProfileId, 
  onSuccess, 
  trigger,
  className 
}: OutreachFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    subject: `Collaboration Opportunity with ${influencer.username}`,
    message: `Hi ${influencer.display_name || influencer.username},

I hope this message finds you well! I've been following your content and I'm really impressed with your engagement and the quality of your posts.

I'd love to discuss a potential collaboration opportunity that I think could be a great fit for both of us. 

Would you be interested in learning more about this partnership opportunity?

Looking forward to hearing from you!

Best regards`,
    collaborationType: 'sponsored_post',
    proposedRate: ''
  })

  const { addToCRM, updateRelationship, isInCRM } = useCRMData(businessProfileId)
  const { showSuccess, showError } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        throw new Error('User not authenticated')
      }

      // First, ensure the influencer is in the CRM if not already
      if (!isInCRM(influencer.id)) {
        await addToCRM(influencer.id, influencer, 'Added for outreach')
      }

      // Send outreach message via API
      console.log('Sending outreach with businessProfileId:', businessProfileId)
      const response = await fetch('/api/outreach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          influencer_id: influencer.id,
          subject: formData.subject,
          message: formData.message,
          collaboration_type: formData.collaborationType,
          proposed_rate: formData.proposedRate ? parseFloat(formData.proposedRate) : null,
          business_profile_id: businessProfileId
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to send outreach')
      }

      const result = await response.json()
      console.log('Outreach sent successfully:', result)

      // Reset form and close dialog
      setFormData({
        subject: `Collaboration Opportunity with ${influencer.username}`,
        message: `Hi ${influencer.display_name || influencer.username},

I hope this message finds you well! I've been following your content and I'm really impressed with your engagement and the quality of your posts.

I'd love to discuss a potential collaboration opportunity that I think could be a great fit for both of us. 

Would you be interested in learning more about this partnership opportunity?

Looking forward to hearing from you!

Best regards`,
        collaborationType: 'sponsored_post',
        proposedRate: ''
      })
      setIsOpen(false)
      
      // Show success toast
      showSuccess(
        'The influencer has been notified and will receive your collaboration request.',
        'Outreach Sent Successfully!'
      )
      
      // Call the success callback to refresh data
      onSuccess?.()
      
    } catch (err) {
      console.error('Failed to send outreach:', err)
      showError(
        err instanceof Error ? err.message : 'There was an error sending your collaboration request. Please try again.',
        'Failed to Send Outreach'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const defaultTrigger = (
    <Button variant="outline" size="sm" className={className}>
      <Mail className="w-4 h-4 mr-2" />
      Send Outreach
    </Button>
  )

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Send Outreach to {influencer.display_name || influencer.username}
          </DialogTitle>
          <DialogDescription>
            Send a personalized collaboration request to this influencer.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-200">
              {error}
            </div>
          )}

          {/* Influencer Info Card */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {influencer.profile_image_url && (
                  <img
                    src={influencer.profile_image_url}
                    alt={influencer.username}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                )}
                <div>
                  <h3 className="font-semibold">
                    {influencer.display_name || influencer.username}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    @{influencer.username} • {influencer.follower_count?.toLocaleString()} followers
                  </p>
                  {influencer.bio && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {influencer.bio}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">Subject Line</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              placeholder="Enter subject line..."
              required
            />
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
              placeholder="Write your personalized outreach message..."
              rows={8}
              required
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              {formData.message.length}/2000 characters
            </p>
          </div>

          {/* Collaboration Type */}
          <div className="space-y-2">
            <Label htmlFor="collaborationType">Collaboration Type</Label>
            <select
              id="collaborationType"
              value={formData.collaborationType}
              onChange={(e) => setFormData(prev => ({ ...prev, collaborationType: e.target.value }))}
              className="w-full p-2 border border-input rounded-md bg-background"
            >
              <option value="sponsored_post">Sponsored Post</option>
              <option value="product_review">Product Review</option>
              <option value="brand_ambassador">Brand Ambassador</option>
              <option value="event_promotion">Event Promotion</option>
              <option value="giveaway">Giveaway/Contest</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Proposed Rate */}
          <div className="space-y-2">
            <Label htmlFor="proposedRate">Proposed Rate (USD)</Label>
            <Input
              id="proposedRate"
              type="number"
              value={formData.proposedRate}
              onChange={(e) => setFormData(prev => ({ ...prev, proposedRate: e.target.value }))}
              placeholder="Enter proposed compensation..."
              min="0"
              step="0.01"
            />
            <p className="text-xs text-muted-foreground">
              Leave empty if discussing rates in the message
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="min-w-[120px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send Outreach
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
