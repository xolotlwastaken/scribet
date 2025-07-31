import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { generateEmbedding } from '@/lib/gemini/client'

// PATCH: Update a business profile and regenerate embedding
export async function PATCH(request: Request) {
  try {
    const { id, updates } = await request.json();
    if (!id || !updates) {
      return NextResponse.json({ error: 'Missing id or updates' }, { status: 400 });
    }

    const supabase = await createClient();
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Prepare text for embedding (all fields except website)
    const {
      company_name = '',
      company_description = '',
      industry = '',
      target_audience = '',
      collaboration_budget = '',
      preferred_niches = []
    } = updates || {};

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
    }

    // Update business profile in business_profiles table, including embedding
    const { data: updatedProfile, error: updateError } = await supabase
      .from('business_profiles')
      .update({ ...updates, embedding })
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating business profile:', updateError);
      return NextResponse.json({ error: 'Failed to update business profile' }, { status: 500 });
    }

    return NextResponse.json({
      message: 'Business profile updated successfully',
      business_profile: updatedProfile
    });
  } catch (error) {
    console.error('Error updating business profile:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
