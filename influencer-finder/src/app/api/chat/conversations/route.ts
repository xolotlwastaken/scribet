import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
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
      } else {
        return NextResponse.json({ conversations: [] }) // No profile, no conversations
      }
    }

    let conversations

    if (isInfluencer) {
      // Influencer - get conversations where they are the influencer
      const { data, error } = await supabase
        .from('chat_conversations')
        .select(`
          *,
          outreach:user_outreach!inner(
            message_content,
            business_profile:business_profiles!inner(
              company_name,
              logo_url,
              brand_user:profiles!inner(
                name,
                avatar_url
              )
            )
          )
        `)
        .eq('influencer_id', influencerId)
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })

      if (error) throw error
      conversations = data
    } else {
      // Brand user - get conversations where they are the brand
      const { data, error } = await supabase
        .from('chat_conversations')
        .select(`
          *,
          outreach:user_outreach!inner(
            message_content,
            influencer:influencers!inner(
              display_name,
              avatar_url,
              platform_data
            )
          )
        `)
        .eq('brand_user_id', user.id)
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })

      if (error) throw error
      conversations = data
    }

    return NextResponse.json({ conversations })
  } catch (error) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json(
      { error: 'Failed to fetch conversations' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { outreach_id } = await request.json()

    if (!outreach_id) {
      return NextResponse.json(
        { error: 'Outreach ID is required' },
        { status: 400 }
      )
    }

    // Verify the outreach exists and get details
    const { data: outreach, error: outreachError } = await supabase
      .from('user_outreach')
      .select('id, user_id, influencer_id')
      .eq('id', outreach_id)
      .single()

    if (outreachError || !outreach) {
      return NextResponse.json(
        { error: 'Outreach not found' },
        { status: 404 }
      )
    }

    // Check if user has permission to create this conversation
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

    const isAuthorized = user.id === outreach.user_id || 
                        (isInfluencer && influencerId === outreach.influencer_id)

    if (!isAuthorized) {
      return NextResponse.json(
        { error: 'Unauthorized to create this conversation' },
        { status: 403 }
      )
    }

    // Check if conversation already exists
    const { data: existingConversation } = await supabase
      .from('chat_conversations')
      .select('id')
      .eq('outreach_id', outreach_id)
      .single()

    if (existingConversation) {
      return NextResponse.json({ conversation: existingConversation })
    }

    // Create new conversation
    const { data: conversation, error: createError } = await supabase
      .from('chat_conversations')
      .insert({
        outreach_id,
        brand_user_id: outreach.user_id,
        influencer_id: outreach.influencer_id
      })
      .select()
      .single()

    if (createError) throw createError

    return NextResponse.json({ conversation }, { status: 201 })
  } catch (error) {
    console.error('Error creating conversation:', error)
    return NextResponse.json(
      { error: 'Failed to create conversation' },
      { status: 500 }
    )
  }
}
