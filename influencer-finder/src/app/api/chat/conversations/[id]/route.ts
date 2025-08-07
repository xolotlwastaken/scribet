import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const conversationId = params.id

    // Verify user has access to this conversation
    const { data: conversation, error: convError } = await supabase
      .from('chat_conversations')
      .select(`
        *,
        outreach:user_outreach!inner(
          message_content,
          business_profile:business_profiles(
            company_name,
            logo_url
          ),
          influencer:influencers!inner(
            display_name,
            avatar_url,
            platform_data
          )
        )
      `)
      .eq('id', conversationId)
      .single()

    if (convError || !conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Check if user is an influencer
    const userType = user.user_metadata?.user_type as 'brand' | 'influencer' | undefined
    const isInfluencer = userType === 'influencer'
    
    let influencerId = null
    if (isInfluencer) {
      const { data: influencerProfile } = await supabase
        .from('influencers')
        .select('id')
        .eq('id', user.id)
        .maybeSingle()

      if (influencerProfile) {
        influencerId = influencerProfile.id
      }
    }

    const isAuthorized = user.id === conversation.brand_user_id || 
                        (isInfluencer && influencerId === conversation.influencer_id)

    if (!isAuthorized) {
      return NextResponse.json(
        { error: 'Unauthorized to access this conversation' },
        { status: 403 }
      )
    }

    return NextResponse.json({ conversation })
  } catch (error) {
    console.error('Error fetching conversation:', error)
    return NextResponse.json(
      { error: 'Failed to fetch conversation' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const conversationId = params.id
    const { action } = await request.json()

    if (action !== 'mark_read') {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }

    // Verify user has access to this conversation
    const { data: conversation, error: convError } = await supabase
      .from('chat_conversations')
      .select('brand_user_id, influencer_id')
      .eq('id', conversationId)
      .single()

    if (convError || !conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Check if user is an influencer
    const userType = user.user_metadata?.user_type as 'brand' | 'influencer' | undefined
    const isInfluencer = userType === 'influencer'
    
    let influencerId = null
    if (isInfluencer) {
      const { data: influencerProfile } = await supabase
        .from('influencers')
        .select('id')
        .eq('id', user.id)
        .maybeSingle()

      if (influencerProfile) {
        influencerId = influencerProfile.id
      }
    }

    let updateField: string

    if (user.id === conversation.brand_user_id) {
      updateField = 'brand_last_read_at'
    } else if (isInfluencer && influencerId === conversation.influencer_id) {
      updateField = 'influencer_last_read_at'
    } else {
      return NextResponse.json(
        { error: 'Unauthorized to update this conversation' },
        { status: 403 }
      )
    }

    // Update the read timestamp
    const { error: updateError } = await supabase
      .from('chat_conversations')
      .update({ [updateField]: new Date().toISOString() })
      .eq('id', conversationId)

    if (updateError) throw updateError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating conversation:', error)
    return NextResponse.json(
      { error: 'Failed to update conversation' },
      { status: 500 }
    )
  }
}
