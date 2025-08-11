import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// POST: Create new outreach record and send message
export async function POST(request: Request) {
  try {
    const {
      influencer_id,
      subject,
      message,
      collaboration_type,
      proposed_rate,
      business_profile_id
    } = await request.json()

    console.log('Outreach API called with:', {
      influencer_id,
      subject,
      collaboration_type,
      proposed_rate,
      business_profile_id,
      message_length: message?.length
    })

    if (!influencer_id || !message) {
      console.log('Missing required fields:', { influencer_id: !!influencer_id, message: !!message })
      return NextResponse.json(
        { error: 'Missing required fields: influencer_id and message' },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      console.log('Authentication error:', userError)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('User authenticated:', user.id)

    // Check if outreach record already exists for this specific combination
    const { data: existingOutreach, error: checkError } = await supabase
      .from('user_outreach')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('influencer_id', influencer_id)
      .eq('business_profile_id', business_profile_id)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      console.log('Error checking existing outreach:', checkError)
    }

    console.log('Existing outreach:', existingOutreach)

    let outreachRecord

    if (existingOutreach) {
      console.log('Updating existing outreach record:', existingOutreach.id)
      // Update existing record
      const { data, error } = await supabase
        .from('user_outreach')
        .update({
          status: 'sent',
          message_content: message,
          business_profile_id: business_profile_id,
          contacted_at: new Date().toISOString(),
          notes: `Collaboration Type: ${collaboration_type}${proposed_rate ? `, Proposed Rate: $${proposed_rate}` : ''}\nSubject: ${subject}`
        })
        .eq('id', existingOutreach.id)
        .select(`
          *,
          influencer:influencers (*)
        `)
        .single()

      if (error) {
        console.error('Error updating outreach record:', error)
        return NextResponse.json(
          { error: 'Failed to update outreach record', details: error.message },
          { status: 500 }
        )
      }

      console.log('Successfully updated outreach record:', data)
      outreachRecord = data
    } else {
      console.log('Creating new outreach record')
      // Create new outreach record
      const { data, error } = await supabase
        .from('user_outreach')
        .insert({
          user_id: user.id,
          influencer_id,
          business_profile_id: business_profile_id,
          status: 'sent',
          message_content: message,
          contacted_at: new Date().toISOString(),
          notes: `Collaboration Type: ${collaboration_type}${proposed_rate ? `, Proposed Rate: $${proposed_rate}` : ''}\nSubject: ${subject}`
        })
        .select(`
          *,
          influencer:influencers (*)
        `)
        .single()

      if (error) {
        console.error('Error creating outreach record:', error)
        return NextResponse.json(
          { error: 'Failed to create outreach record', details: error.message },
          { status: 500 }
        )
      }

      console.log('Successfully created outreach record:', data)
      outreachRecord = data
    }

    // TODO: In a real-world scenario, you would integrate with an email service
    // like SendGrid, Mailgun, or Resend to actually send the email
    // For now, we're just storing the outreach record

    // Auto-create chat conversation for this outreach using the new product-profile system
    try {
      console.log('Creating chat conversation for outreach:', outreachRecord.id)
      
      // Check if conversation already exists for this product profile + influencer
      const { data: existingConversation } = await supabase
        .from('chat_conversations')
        .select('id')
        .eq('product_profile_id', business_profile_id)
        .eq('influencer_id', outreachRecord.influencer_id)
        .single()

      let conversation = existingConversation

      if (!existingConversation) {
        // Create new conversation
        const { data: newConversation, error: conversationError } = await supabase
          .from('chat_conversations')
          .insert({
            product_profile_id: business_profile_id,
            brand_user_id: user.id,
            influencer_id: outreachRecord.influencer_id
          })
          .select()
          .single()

        if (conversationError) {
          console.error('Error creating conversation:', conversationError)
          // Don't fail the outreach if conversation creation fails
          return NextResponse.json({
            message: 'Outreach sent successfully',
            outreach: outreachRecord
          })
        }
        
        conversation = newConversation
        console.log('Successfully created conversation:', conversation?.id)
      } else {
        console.log('Using existing conversation:', conversation?.id)
      }
      
      // Only create message if we have a valid conversation
      if (conversation) {
        // Add initial outreach message to the conversation
        const { error: messageError } = await supabase
          .from('chat_messages')
          .insert({
            conversation_id: conversation.id,
            sender_id: user.id,
            sender_type: 'brand',
            content: `Outreach sent: "${subject}"\n\n${message}`,
            message_type: 'text'
          })

        if (messageError) {
          console.error('Error creating initial message:', messageError)
        } else {
          console.log('Successfully created initial outreach message')
        }
      }
    } catch (error: unknown) {
      console.error('Unexpected error creating conversation:', error)
      // Continue with successful outreach response
    }

    return NextResponse.json({
      message: 'Outreach sent successfully',
      outreach: outreachRecord
    })

  } catch (error: unknown) {
    console.error('Error in outreach API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET: Get outreach records for the current user
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const influencer_id = searchParams.get('influencer_id')

    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let query = supabase
      .from('user_outreach')
      .select(`
        *,
        influencer:influencers (*)
      `)
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })

    // Apply filters
    if (status) {
      query = query.eq('status', status)
    }

    if (influencer_id) {
      query = query.eq('influencer_id', influencer_id)
    }

    const { data, error } = await query

    if (error) {
      console.error('Error fetching outreach records:', error)
      return NextResponse.json(
        { error: 'Failed to fetch outreach records' },
        { status: 500 }
      )
    }

    return NextResponse.json({ outreach: data })

  } catch (error: unknown) {
    console.error('Error in outreach API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT: Update outreach status (for influencer responses)
export async function PUT(request: Request) {
  try {
    const {
      outreach_id,
      status,
      response_message,
      notes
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

    // Verify the outreach record exists and user has access
    const { data: existingOutreach, error: fetchError } = await supabase
      .from('user_outreach')
      .select('id, user_id, influencer_id, notes')
      .eq('id', outreach_id)
      .single()

    if (fetchError || !existingOutreach) {
      return NextResponse.json(
        { error: 'Outreach record not found' },
        { status: 404 }
      )
    }

    // Update the outreach record
    const updateData: Record<string, any> = {
      status,
      updated_at: new Date().toISOString()
    }

    if (response_message) {
      updateData.notes = existingOutreach.notes 
        ? `${existingOutreach.notes}\n\nResponse: ${response_message}`
        : `Response: ${response_message}`
    }

    if (notes) {
      updateData.notes = existingOutreach.notes 
        ? `${existingOutreach.notes}\n\n${notes}`
        : notes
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
      message: 'Outreach updated successfully',
      outreach: data
    })

  } catch (error: unknown) {
    console.error('Error in outreach API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
