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

    const { searchParams } = new URL(request.url)
    const conversationId = searchParams.get('conversation_id')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!conversationId) {
      return NextResponse.json(
        { error: 'Conversation ID is required' },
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

    const isAuthorized = user.id === conversation.brand_user_id || 
                        (isInfluencer && influencerId === conversation.influencer_id)

    if (!isAuthorized) {
      return NextResponse.json(
        { error: 'Unauthorized to access this conversation' },
        { status: 403 }
      )
    }

    // Get messages
    const { data: messages, error: messagesError } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (messagesError) throw messagesError

    return NextResponse.json({ messages })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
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

    const { conversation_id, content, message_type = 'text', file_url, file_name, file_size } = await request.json()

    if (!conversation_id || !content) {
      return NextResponse.json(
        { error: 'Conversation ID and content are required' },
        { status: 400 }
      )
    }

    // For file messages, validate file data
    if (message_type === 'file' && (!file_url || !file_name)) {
      return NextResponse.json(
        { error: 'File URL and file name are required for file messages' },
        { status: 400 }
      )
    }

    // Verify user has access to this conversation and get sender type
    const { data: conversation, error: convError } = await supabase
      .from('chat_conversations')
      .select('brand_user_id, influencer_id')
      .eq('id', conversation_id)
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

    let senderType: 'brand' | 'influencer'
    let senderId: string

    if (user.id === conversation.brand_user_id) {
      senderType = 'brand'
      senderId = user.id
    } else if (isInfluencer && influencerId === conversation.influencer_id) {
      senderType = 'influencer'
      senderId = influencerId
    } else {
      return NextResponse.json(
        { error: 'Unauthorized to send messages in this conversation' },
        { status: 403 }
      )
    }

    // Create message
    const messageData: any = {
      conversation_id,
      sender_id: senderId,
      sender_type: senderType,
      content,
      message_type
    }

    // Add file data if it's a file message
    if (message_type === 'file') {
      messageData.file_url = file_url
      messageData.file_name = file_name
      messageData.file_size = file_size
    }

    const { data: message, error: messageError } = await supabase
      .from('chat_messages')
      .insert(messageData)
      .select()
      .single()

    if (messageError) throw messageError

    return NextResponse.json({ message }, { status: 201 })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    )
  }
}
