import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { user_type } = await request.json()
    
    if (!user_type || !['brand', 'influencer'].includes(user_type)) {
      return NextResponse.json(
        { error: 'Invalid user type' },
        { status: 400 }
      )
    }
    
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Update user metadata with selected role
    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        user_type,
        verified_accounts: [],
        registration_completed: false,
        onboarding_complete: false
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
      message: 'User type updated successfully',
      user_type 
    })
  } catch (error) {
    console.error('Error setting user type:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
