# Google Speech-to-Text Setup Guide

This guide explains how to set up Google Cloud Speech-to-Text API for real transcription in Scribet.

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Speech-to-Text API:
   - Go to APIs & Services → Library
   - Search for "Speech-to-Text API"
   - Click Enable

## Step 2: Create API Credentials

You have two main options for authentication:

### Option A: API Key (Simpler, Recommended for Development)
1. Go to APIs & Services → Credentials
2. Click "Create Credentials" → "API Key"
3. Copy the API key and store it securely
4. **Important**: Restrict the API key:
   - Click on the API key to edit it
   - Under "API restrictions", select "Restrict key"
   - Choose "Cloud Speech-to-Text API"
   - Under "Application restrictions", you can optionally restrict by HTTP referrers or IP addresses

### Option B: Service Account (More Secure, Recommended for Production)
1. Go to APIs & Services → Credentials
2. Click "Create Credentials" → "Service Account"
3. Enter a name and description for the service account
4. Grant the "Cloud Speech-to-Text API User" role
5. Click "Done"
6. Click on the created service account
7. Go to the "Keys" tab
8. Click "Add Key" → "Create new key" → "JSON"
9. Download the JSON key file and store it securely

**Note**: If you choose the service account option, you'll need to modify the Edge Function to use service account authentication instead of API key authentication.

## Step 3: Configure Environment Variables

### Secure Backend Implementation (Recommended)
Add the following environment variable to your `.env.local` file (without the NEXT_PUBLIC_ prefix to keep it secure):

```bash
# Google Cloud Speech-to-Text API Key (server-side only, secure)
GOOGLE_CLOUD_API_KEY=your_api_key_here
```

**Security Benefits**: 
- API key is only visible on the server
- No client-side exposure
- Better security for production use
- API key cannot be extracted from browser

### For Service Account Authentication (Option B - Edge Functions Only)
If you have Supabase Pro plan and can deploy Edge Functions:

```bash
GOOGLE_SERVICE_ACCOUNT_KEY=base64_encoded_json_here
```

### Supabase Edge Function Configuration

For the Supabase Edge Function, you'll need to set the environment variable in your Supabase project:

1. Go to your Supabase dashboard
2. Navigate to Settings → Edge Functions
3. Add the environment variable:
   - **For API Key**: Name: `GOOGLE_CLOUD_API_KEY`, Value: Your Google Cloud API key
   - **For Service Account**: Name: `GOOGLE_SERVICE_ACCOUNT_KEY`, Value: Your base64-encoded JSON key

## Authentication Methods Comparison

| Method | Security | Setup Complexity | Best For |
|--------|----------|------------------|----------|
| **API Key** | Medium | Simple | Development, prototyping |
| **Service Account** | High | Moderate | Production, team projects |
| **OAuth 2.0** | High | Complex | User-facing applications |

**Recommendation**: 
- **Start with API Key** for development and testing
- **Upgrade to Service Account** for production deployment
- **OAuth 2.0** is not needed for this server-side use case

## Step 4: Setup Method

### Current Implementation: Secure Backend API
The current implementation uses a Next.js API route to handle Google Speech-to-Text calls on the server-side, keeping your API key completely secure.

**Pros:**
- API key completely hidden from browser
- Server-side processing for better security
- Works with any Supabase plan
- No client-side API exposure

**Cons:**
- None! This is the recommended approach

### Alternative: Edge Functions (Requires Supabase Pro)
If you have Supabase Pro plan, you can also deploy the Edge Function for server-side processing:

```bash
npx supabase functions deploy transcribe-audio
```

## Step 5: Secure Your API Key

Since the API key will be visible in the browser, it's important to secure it:

1. **Restrict the API Key:**
   - Go to Google Cloud Console → APIs & Services → Credentials
   - Choose only "Cloud Speech-to-Text API"

## Step 6: Test the Integration

1. Add your Google Cloud API key to `.env.local`:
   ```bash
   GOOGLE_CLOUD_API_KEY=your_actual_api_key_here
   ```

2. Restart your development server: `npm run dev`

3. Go to the recording page in your app

4. Record some audio and save it

5. The system will now use Google Speech-to-Text for real transcription!

**Note**: If the Google API call fails (due to network issues, API limits, etc.), the system will automatically fall back to mock transcription, so your app will always work.

## API Limits and Pricing

- Google Cloud Speech-to-Text has usage limits and pricing
- Free tier includes 60 minutes per month
- Check [Google Cloud Pricing](https://cloud.google.com/speech-to-text/pricing) for details

## Fallback to Mock

If the Google API is not configured or fails, the system will automatically fall back to the mock transcription for development purposes.

## Supported Audio Formats

The current implementation supports:
- WebM with Opus codec (Chrome, Firefox)
- MP4 with AAC (Safari)
- Sample rate: 48kHz
- Auto-detection of audio encoding

## Features Enabled

- Automatic punctuation
- Word-level timestamps
- Confidence scores
- Enhanced model for better accuracy
- Support for multiple languages (configurable)
