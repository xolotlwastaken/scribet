import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

async function testDatabaseConnection() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('business_profiles')
      .select('count')
      .limit(1)
    
    return {
      status: error ? 'error' : 'healthy',
      message: error ? error.message : 'Database connection successful'
    }
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Database connection failed'
    }
  }
}

async function testGeminiAPI() {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return {
        status: 'error',
        message: 'Gemini API key not configured'
      }
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`,
      { method: 'GET' }
    )
    
    return {
      status: response.ok ? 'healthy' : 'error',
      message: response.ok ? 'Gemini API connection successful' : `HTTP ${response.status}`
    }
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Gemini API connection failed'
    }
  }
}

export async function GET() {
  const checks = {
    database: await testDatabaseConnection(),
    gemini: await testGeminiAPI(),
    timestamp: new Date().toISOString(),
    environment: {
      nodeEnv: process.env.NODE_ENV,
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasSupabaseKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      hasGeminiKey: !!process.env.GEMINI_API_KEY,
    }
  }
  
  const isHealthy = checks.database.status === 'healthy' && checks.gemini.status === 'healthy'
  
  return NextResponse.json(checks, {
    status: isHealthy ? 200 : 503,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  })
}
