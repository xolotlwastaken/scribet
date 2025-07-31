
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { generateEmbedding } from '@/lib/gemini/client'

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


    // Prepare text for embedding (all fields except website)
    const {
      company_name = '',
      company_description = '',
      industry = '',
      target_audience = '',
      collaboration_budget = '',
      preferred_niches = []
    } = brand_profile || {};

    const embeddingText = `
      Name: ${company_name}
      Description: ${company_description}
      Industry: ${industry}
      Target Audience: ${target_audience}
      Collaboration Budget: ${collaboration_budget}
      Preferred Niches: ${(preferred_niches || []).join(', ')}
    `;

    let embedding: number[] | null = null;
    try {
      embedding = await generateEmbedding(embeddingText);
    } catch (embedErr) {
      console.error('Error generating embedding for business profile:', embedErr);
      // Optionally, you could return an error here or proceed with null embedding
    }

    // Insert business profile into business_profiles table, including embedding
    const { data: insertedProfile, error: insertError } = await supabase
      .from('business_profiles')
      .insert({
        ...brand_profile,
        user_id: user.id,
        embedding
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
