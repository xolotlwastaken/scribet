import { NextRequest, NextResponse } from 'next/server'
import { generateOutreachMessage } from '@/lib/gemini/client'
import { messageGenerationSchema } from '@/lib/validations'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { productDescription, influencerName, influencerBio, userNotes } = 
      messageGenerationSchema.parse(body)

    const message = await generateOutreachMessage(
      productDescription,
      influencerName,
      influencerBio,
      userNotes
    )

    return NextResponse.json({ message })
  } catch (error) {
    console.error('Message generation error:', error)
    return NextResponse.json({ error: 'Failed to generate message' }, { status: 500 })
  }
}
