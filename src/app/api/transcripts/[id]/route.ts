import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { folder_id } = await request.json();
    const supabase = createRouteHandlerClient<Database>({ cookies });

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Verify the transcript belongs to the user
    const { data: transcript, error: transcriptError } = await supabase
      .from('transcripts')
      .select('id, user_id')
      .eq('id', params.id)
      .eq('user_id', user.id)
      .single();

    if (transcriptError || !transcript) {
      return NextResponse.json(
        { error: 'Transcript not found or access denied' },
        { status: 404 }
      );
    }

    // If folder_id is provided, verify the folder belongs to the user
    if (folder_id) {
      const { data: folder, error: folderError } = await supabase
        .from('folders')
        .select('id, user_id')
        .eq('id', folder_id)
        .eq('user_id', user.id)
        .single();

      if (folderError || !folder) {
        return NextResponse.json(
          { error: 'Folder not found or access denied' },
          { status: 404 }
        );
      }
    }

    // Update the transcript's folder_id
    const { data: updatedTranscript, error: updateError } = await supabase
      .from('transcripts')
      .update({ 
        folder_id: folder_id || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', params.id)
      .eq('user_id', user.id)
      .select('*, folders(name)')
      .single();

    if (updateError) {
      console.error('Error updating transcript:', updateError);
      return NextResponse.json(
        { error: 'Failed to move transcript' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      transcript: updatedTranscript
    });

  } catch (error) {
    console.error('Error in move transcript API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
