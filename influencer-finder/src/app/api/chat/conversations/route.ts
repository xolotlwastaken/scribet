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

    // Get product_profile_id from query params for filtering
    const { searchParams } = new URL(request.url)
    const productProfileId = searchParams.get('product_profile_id')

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
      let query = supabase
        .from('chat_conversations')
        .select(`
          *,
          business_profiles!product_profile_id(
            company_name,
            industry,
            user_id
          ),
          influencers!influencer_id(
            display_name,
            profile_image_url
          )
        `)
        .eq('influencer_id', influencerId)

      // Filter by product profile if specified
      if (productProfileId) {
        query = query.eq('product_profile_id', productProfileId)
      }

      const { data, error } = await query
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })

      if (error) throw error
      
      // Debug logging for influencer conversations
      console.log('Influencer conversations raw data:')
      data?.forEach((conv, i) => {
        console.log(`Conversation ${i + 1}:`, {
          id: conv.id,
          product_profile_id: conv.product_profile_id,
          business_profiles: conv.business_profiles,
          influencers: conv.influencers
        })
      })
      
      // Let's also check if business_profiles exist independently
      if (data && data.length > 0) {
        console.log('Checking business_profiles independently...')
        for (const conv of data) {
          if (conv.product_profile_id) {
            const { data: bp, error: bpError } = await supabase
              .from('business_profiles')
              .select('id, company_name, industry, user_id')
              .eq('id', conv.product_profile_id)
              .single()
            
            console.log(`Business profile for ${conv.product_profile_id}:`, { bp, bpError })
          }
        }
      }
      
      conversations = data
    } else {
      // Brand user - get conversations where they are the brand
      let query = supabase
        .from('chat_conversations')
        .select(`
          *,
          influencers!influencer_id(
            display_name,
            profile_image_url
          ),
          business_profiles!product_profile_id(
            company_name,
            industry
          )
        `)
        .eq('brand_user_id', user.id)

      // Filter by product profile if specified
      if (productProfileId) {
        query = query.eq('product_profile_id', productProfileId)
      }

      const { data, error } = await query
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

    const { product_profile_id, influencer_id } = await request.json()

    if (!product_profile_id || !influencer_id) {
      return NextResponse.json(
        { error: 'Product profile ID and influencer ID are required' },
        { status: 400 }
      )
    }

    // Verify the product profile exists and user owns it
    const { data: productProfile, error: profileError } = await supabase
      .from('business_profiles')
      .select('id, user_id')
      .eq('id', product_profile_id)
      .single()

    if (profileError || !productProfile) {
      return NextResponse.json(
        { error: 'Product profile not found' },
        { status: 404 }
      )
    }

    // Verify the influencer exists
    const { data: influencer, error: influencerError } = await supabase
      .from('influencers')
      .select('id')
      .eq('id', influencer_id)
      .single()

    if (influencerError || !influencer) {
      return NextResponse.json(
        { error: 'Influencer not found' },
        { status: 404 }
      )
    }

    // Check authorization
    const userType = user.user_metadata?.user_type as 'brand' | 'influencer' | undefined
    const isInfluencer = userType === 'influencer'
    
    let userInfluencerId = null
    if (isInfluencer) {
      const { data: influencerProfile } = await supabase
        .from('influencers')
        .select('id')
        .eq('id', user.id)
        .maybeSingle()

      if (influencerProfile) {
        userInfluencerId = influencerProfile.id
      }
    }

    const isAuthorized = user.id === productProfile.user_id || 
                        (isInfluencer && userInfluencerId === influencer_id)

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
      .eq('product_profile_id', product_profile_id)
      .eq('influencer_id', influencer_id)
      .single()

    if (existingConversation) {
      return NextResponse.json({ conversation: existingConversation })
    }

    // Create new conversation
    const { data: conversation, error: createError } = await supabase
      .from('chat_conversations')
      .insert({
        product_profile_id,
        brand_user_id: productProfile.user_id,
        influencer_id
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
