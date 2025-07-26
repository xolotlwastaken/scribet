'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CRMRelationship } from '@/types/influencer'

interface StatusUpdateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  relationship: CRMRelationship
  onUpdate: (updates: {
    status?: 'draft' | 'sent' | 'replied' | 'interested' | 'ignored'
    notes?: string | null
    message_content?: string | null
    contacted_at?: string
  }) => Promise<void>
  isLoading: boolean
}

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Not Contacted' },
  { value: 'sent', label: 'Reached Out' },
  { value: 'replied', label: 'Responded' },
  { value: 'interested', label: 'Interested' },
  { value: 'ignored', label: 'No Response' },
]

export function StatusUpdateDialog({
  open,
  onOpenChange,
  relationship,
  onUpdate,
  isLoading
}: StatusUpdateDialogProps) {
  const [status, setStatus] = useState<'draft' | 'sent' | 'replied' | 'interested' | 'ignored'>(relationship.status)
  const [notes, setNotes] = useState(relationship.notes || '')
  const [messageContent, setMessageContent] = useState(relationship.message_content || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const updates: {
      status: 'draft' | 'sent' | 'replied' | 'interested' | 'ignored'
      notes: string | null
      message_content: string | null
      contacted_at?: string
    } = {
      status: status,
      notes: notes.trim() || null,
      message_content: messageContent.trim() || null,
    }

    // If marking as sent and no previous contact date, set it now
    if (status === 'sent' && !relationship.contacted_at) {
      updates.contacted_at = new Date().toISOString()
    }

    await onUpdate(updates)
  }

  const handleStatusChange = (value: string) => {
    setStatus(value as 'draft' | 'sent' | 'replied' | 'interested' | 'ignored')
  }

  const hasChanges = 
    status !== relationship.status ||
    notes !== (relationship.notes || '') ||
    messageContent !== (relationship.message_content || '')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Update Outreach Status</DialogTitle>
          <DialogDescription>
            Update the status and notes for {relationship.influencer.display_name || relationship.influencer.username}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={status} onValueChange={handleStatusChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Message/Outreach Content</Label>
            <Textarea
              id="message"
              placeholder="What message did you send or plan to send?"
              value={messageContent}
              onChange={(e) => setMessageContent(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Personal Notes</Label>
            <Textarea
              id="notes"
              placeholder="Add any personal notes about this influencer or the outreach..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!hasChanges || isLoading}
            >
              {isLoading ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
