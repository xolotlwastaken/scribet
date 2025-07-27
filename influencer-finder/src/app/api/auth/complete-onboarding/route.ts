import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { onboarding_complete, verification_status } = await request.json()

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'User not authenticated' },
        { status: 401 }
      )
    }

    // Update user metadata with onboarding completion
    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        onboarding_complete: onboarding_complete,
        verification_status: verification_status,
        updated_at: new Date().toISOString()
      }
    })

    if (updateError) {
      console.error('Error updating user metadata:', updateError)
      return NextResponse.json(
        { error: 'Failed to update user data' },
        { status: 500 }
      )
    }

    return NextResponse.json({ 
      success: true,
      message: 'Onboarding completed successfully'
    })

  } catch (error) {
    console.error('Error in complete-onboarding:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
