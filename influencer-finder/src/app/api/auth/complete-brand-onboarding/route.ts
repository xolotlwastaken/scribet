import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { onboarding_complete, brand_profile } = await request.json()
    
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Update user metadata with onboarding completion and brand profile
    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        onboarding_complete,
        brand_profile,
        registration_completed: true
      }
    })

    if (updateError) {
      console.error('Error updating user metadata:', updateError)
      return NextResponse.json(
        { error: 'Failed to update user metadata' },
        { status: 500 }
      )
    }

    return NextResponse.json({ 
      message: 'Brand onboarding completed successfully',
      onboarding_complete 
    })
  } catch (error) {
    console.error('Error completing brand onboarding:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
