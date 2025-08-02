import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// GET: Get outreach requests for the current influencer
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      console.error('Auth error:', userError)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('API called by user:', user.email)

    // First, let's check what influencers match this user
    const { data: matchingInfluencers, error: influencerError } = await supabase
      .from('influencers')
      .select('*')
      .or(`username.ilike.%${user.email?.split('@')[0]}%,display_name.ilike.%${user.email?.split('@')[0]}%`)

    console.log('Matching influencers:', matchingInfluencers)
    console.log('User email prefix:', user.email?.split('@')[0])

    // Query user_outreach table with proper joins
    // The RLS policies will automatically filter to show only outreach sent to this user's influencer profiles
    let query = supabase
      .from('user_outreach')
      .select(`
        *,
        influencer:influencers (
          id,
          username,
          display_name,
          bio,
          follower_count,
          profile_image_url,
          verified,
          topics
        ),
        business_profile:business_profiles (
          id,
          company_name,
          company_description,
          website
        )
      `)
      .order('created_at', { ascending: false })

    // Apply status filter if provided
    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching outreach records:', error)
      console.error('Query details:', { user: user.email, status })
      return NextResponse.json(
        { error: 'Failed to fetch outreach records', details: error.message },
        { status: 500 }
      )
    }

    console.log(`Found ${data?.length || 0} outreach records for user ${user.email}`)

    return NextResponse.json({ outreach: data || [] })

  } catch (error) {
    console.error('Error in influencer outreach API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT: Update outreach status (influencer response)
export async function PUT(request: Request) {
  try {
    const {
      outreach_id,
      status,
      response_message
    } = await request.json()

    if (!outreach_id || !status) {
      return NextResponse.json(
        { error: 'Missing required fields: outreach_id and status' },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get the outreach record to verify it exists and get current notes
    const { data: existingOutreach, error: fetchError } = await supabase
      .from('user_outreach')
      .select(`
        id, 
        notes, 
        influencer_id, 
        influencer:influencers!inner(username)
      `)
      .eq('id', outreach_id)
      .single()

    if (fetchError || !existingOutreach) {
      return NextResponse.json(
        { error: 'Outreach record not found or access denied' },
        { status: 404 }
      )
    }

    // With the new RLS policy, if we can read the record, we can update it
    // The policy handles the authorization automatically

    // Update the outreach record with response
    const updateData: Record<string, any> = {
      status,
      updated_at: new Date().toISOString()
    }

    if (response_message) {
      updateData.notes = existingOutreach.notes 
        ? `${existingOutreach.notes}\n\nInfluencer Response: ${response_message}`
        : `Influencer Response: ${response_message}`
    }

    const { data, error } = await supabase
      .from('user_outreach')
      .update(updateData)
      .eq('id', outreach_id)
      .select(`
        *,
        influencer:influencers (*)
      `)
      .single()

    if (error) {
      console.error('Error updating outreach record:', error)
      return NextResponse.json(
        { error: 'Failed to update outreach record' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: 'Response submitted successfully',
      outreach: data
    })

  } catch (error) {
    console.error('Error in influencer outreach API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
