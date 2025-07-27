import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyRedditProfile } from '@/lib/verification/reddit-api'
import { VerifiedAccount } from '@/types/user'

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json()

    if (!username) {
      return NextResponse.json(
        { error: 'Username is required' },
        { status: 400 }
      )
    }

    // Get current user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Verify Reddit profile
    const verificationResult = await verifyRedditProfile(username)

    if (!verificationResult.success) {
      return NextResponse.json(
        { error: verificationResult.error || 'Verification failed' },
        { status: 400 }
      )
    }

    // Update user metadata with verification data
    const currentMetadata = user.user_metadata || {}
    const verifiedAccounts = currentMetadata.verified_accounts || []
    
    // Remove existing Reddit verification if any
    const updatedAccounts = verifiedAccounts.filter((account: VerifiedAccount) => account.platform !== 'reddit')
    
    // Add new verification
    updatedAccounts.push({
      platform: 'reddit',
      username: verificationResult.username,
      profile_url: verificationResult.verification_data.profile_url,
      verified_at: verificationResult.verification_data.verified_at,
      verification_data: verificationResult.verification_data
    })

    // Update user metadata
    const { error: updateError } = await supabase.auth.updateUser({
      data: {
        ...currentMetadata,
        verified_accounts: updatedAccounts
      }
    })

    if (updateError) {
      console.error('Error updating user metadata:', updateError)
      return NextResponse.json(
        { error: 'Failed to save verification data' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      verification: verificationResult
    })

  } catch (error) {
    console.error('Reddit verification API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
