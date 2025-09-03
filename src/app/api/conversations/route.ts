// API route for conversation management

import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { RagChatClient } from '@/lib/chat/rag-client';
import { ServerRagChatClient } from '@/lib/chat/server-rag-client';
import type { Database } from '@/types/database';

// Create new conversation
export async function POST(request: NextRequest) {
  try {
    const { title, folderId } = await request.json();

    if (!title || typeof title !== 'string') {
      return NextResponse.json(
        { error: 'Title is required and must be a string' },
        { status: 400 }
      );
    }

    if (!folderId || typeof folderId !== 'string') {
      return NextResponse.json(
        { error: 'Folder ID is required and must be a string' },
        { status: 400 }
      );
    }

    // Initialize Supabase client
    const supabase = createRouteHandlerClient<Database>({ cookies });

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Initialize RAG chat client
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Google AI API key not configured' },
        { status: 500 }
      );
    }

    const ragClient = new ServerRagChatClient(apiKey);

    // Get or create conversation (ensures only one per folder)
    const conversationId = await ragClient.getOrCreateConversation(
      title,
      folderId,
      user.id  // Pass the authenticated user ID
    );

    return NextResponse.json({
      success: true,
      conversationId,
      title,
      folderId,
    });

  } catch (error) {
    console.error('Create conversation API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Get user conversations
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const folderId = url.searchParams.get('folderId');

    // Initialize Supabase client
    const supabase = createRouteHandlerClient<Database>({ cookies });

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get conversations from database
    let query = supabase
      .from('chat_conversations')
      .select(`
        id,
        title,
        folder_id,
        created_at,
        updated_at
      `)
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (folderId && folderId !== 'null') {
      query = query.eq('folder_id', folderId);
    } else if (folderId === 'null') {
      query = query.is('folder_id', null);
    }

    const { data: conversations, error: dbError } = await query;

    if (dbError) {
      throw dbError;
    }

    return NextResponse.json({
      conversations: conversations || [],
      folderId,
    });

  } catch (error) {
    console.error('Get conversations API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
