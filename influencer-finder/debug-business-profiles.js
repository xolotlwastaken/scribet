// Quick debug script to check business_profiles data
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkBusinessProfiles() {
  console.log('Checking business_profiles table...')
  
  const { data, error } = await supabase
    .from('business_profiles')
    .select('*')
    .limit(5)
  
  if (error) {
    console.error('Error:', error)
  } else {
    console.log('Business profiles found:', data?.length || 0)
    console.log('Sample data:', JSON.stringify(data, null, 2))
  }
}

async function checkChatConversations() {
  console.log('\nChecking chat_conversations table...')
  
  const { data, error } = await supabase
    .from('chat_conversations')
    .select('id, product_profile_id, brand_user_id, influencer_id')
    .limit(5)
  
  if (error) {
    console.error('Error:', error)
  } else {
    console.log('Chat conversations found:', data?.length || 0)
    console.log('Sample data:', JSON.stringify(data, null, 2))
  }
}

checkBusinessProfiles()
checkChatConversations()
