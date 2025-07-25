import { z } from 'zod'

export const searchFormSchema = z.object({
  query: z.string().min(1, 'Please enter a search query'),
  minFollowers: z.number().min(0).optional(),
  maxFollowers: z.number().min(0).optional(),
  verified: z.boolean().optional(),
})

export const outreachSchema = z.object({
  influencerId: z.string().uuid(),
  status: z.enum(['draft', 'sent', 'replied', 'ignored', 'interested']),
  messageContent: z.string().optional(),
  notes: z.string().optional(),
})

export const messageGenerationSchema = z.object({
  productDescription: z.string().min(1),
  influencerName: z.string().min(1),
  influencerBio: z.string().min(1),
  userNotes: z.string().optional(),
})
