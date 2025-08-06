import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { generateEmbedding } from '@/lib/gemini/client'

// PATCH: Update a business profile and regenerate embedding
export async function PATCH(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id')?.replace('eq.', '');
    const userId = url.searchParams.get('user_id')?.replace('eq.', '');
    
    // Get the updates from the request body
    const updates = await request.json();
    
    console.log('PATCH request received:', { id, userId, updates });
    
    if (!id) {
      return NextResponse.json({ error: 'Missing id parameter' }, { status: 400 });
    }

    const supabase = await createClient();
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      console.error('Auth error:', userError);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Authenticated user:', user.id);

    // Verify user owns this profile (if userId is provided in query)
    if (userId && user.id !== userId) {
      console.error('User ID mismatch:', { requestedUserId: userId, actualUserId: user.id });
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // First, get the current profile to ensure we have all fields for embedding
    const { data: currentProfile, error: fetchError } = await supabase
      .from('business_profiles')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (fetchError || !currentProfile) {
      console.error('Error fetching current profile:', fetchError);
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    // Merge current profile with updates to get complete profile data
    // Exclude any existing embedding from updates to ensure we use the freshly generated one
    const { embedding: _, ...updatesWithoutEmbedding } = updates;
    const mergedProfile = { ...currentProfile, ...updatesWithoutEmbedding };

    // Prepare text for embedding using complete profile data
    const {
      company_name = '',
      company_description = '',
      industry = '',
      target_audience = '',
      collaboration_budget = '',
      preferred_niches = []
    } = mergedProfile;

    const embeddingText = `
      Name: ${company_name}
      Description: ${company_description}
      Industry: ${industry}
      Target Audience: ${target_audience}
      Collaboration Budget: ${collaboration_budget}
      Preferred Niches: ${(preferred_niches || []).join(', ')}
    `.trim();

    let embedding: number[] | null = null;
    try {
      embedding = await generateEmbedding(embeddingText);
    } catch (embedErr) {
      console.error('Error generating embedding for business profile:', embedErr);
      // Continue with update even if embedding fails
    }

    console.log(embedding);

    // Update business profile in business_profiles table, including the freshly generated embedding
    const updateData = embedding 
      ? { ...updatesWithoutEmbedding, embedding } 
      : updatesWithoutEmbedding;
          
    console.log(updateData);
    
    const { data: updatedProfile, error: updateError } = await supabase
      .from('business_profiles')
      .update(updateData)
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
      business_profile: updatedProfile,
      embedding_updated: !!embedding
    });
  } catch (error) {
    console.error('Error updating business profile:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
