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

    // Insert business profile into business_profiles table
    const { data: insertedProfile, error: insertError } = await supabase
      .from('business_profiles')
      .insert({
        ...brand_profile,
        user_id: user.id
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting business profile:', insertError);
      return NextResponse.json(
        { error: 'Failed to create business profile' },
        { status: 500 }
      );
    }

    // Update user metadata with onboarding completion
    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        onboarding_complete,
        registration_completed: true
      }
    });

    if (updateError) {
      console.error('Error updating user metadata:', updateError);
      return NextResponse.json(
        { error: 'Failed to update user metadata' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'Brand onboarding completed successfully',
      onboarding_complete,
      business_profile: insertedProfile
    });
  } catch (error) {
    console.error('Error completing brand onboarding:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
