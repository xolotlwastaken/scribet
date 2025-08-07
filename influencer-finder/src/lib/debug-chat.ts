import { createClient } from '@/lib/supabase/client'

// Simple test function for debugging chat queries
export async function testChatAccess() {
  const supabase = createClient()
  
  try {
    console.log('Testing chat access...')
    
    // Test 1: Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError) {
      console.error('Auth error:', authError)
      return
    }
    if (!user) {
      console.error('No user found')
      return
    }
    console.log('✓ User authenticated:', user.id)

    // Test 2: Check if user is an influencer (verified profile)
    const { data: verifiedInfluencer, error: verifiedInfluencerError } = await supabase
      .from('verified_influencer_profiles')
      .select('id, user_id')
      .eq('user_id', user.id)
      .maybeSingle()
    
    if (verifiedInfluencerError) {
      console.error('Error checking verified influencer:', verifiedInfluencerError)
    } else {
      console.log('Verified influencer check:', verifiedInfluencer ? `✓ Verified Influencer ID: ${verifiedInfluencer.id}` : '✓ Not a verified influencer (brand user or unverified)')
    }

    // Test 3: Check basic chat_conversations access
    const { data: conversations, error: conversationsError } = await supabase
      .from('chat_conversations')
      .select('*')
      .limit(5)
    
    if (conversationsError) {
      console.error('Error accessing conversations:', conversationsError)
    } else {
      console.log('✓ Basic conversations access works, found:', conversations?.length || 0)
    }

    // Test 4: Check user_outreach access
    const { data: outreach, error: outreachError } = await supabase
      .from('user_outreach')
      .select('*')
      .limit(5)
    
    if (outreachError) {
      console.error('Error accessing outreach:', outreachError)
    } else {
      console.log('✓ Outreach access works, found:', outreach?.length || 0)
    }

    // Test 5: Try simple join
    const { data: joinTest, error: joinError } = await supabase
      .from('chat_conversations')
      .select(`
        *,
        user_outreach(*)
      `)
      .limit(3)
    
    if (joinError) {
      console.error('Error with join query:', joinError)
    } else {
      console.log('✓ Join query works, found:', joinTest?.length || 0)
    }

  } catch (error) {
    console.error('Unexpected error in chat test:', error)
  }
}

// Call this function in the browser console to debug
if (typeof window !== 'undefined') {
  (window as any).testChatAccess = testChatAccess
}
