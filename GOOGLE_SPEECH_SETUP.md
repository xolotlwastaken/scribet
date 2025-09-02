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

1. Go to APIs & Services → Credentials
2. Click "Create Credentials" → "API Key"
3. Copy the API key and store it securely

## Step 3: Configure Environment Variables

Add the following environment variable to your `.env.local` file:

```bash
# Google Cloud Speech-to-Text API Key
GOOGLE_CLOUD_API_KEY=your_api_key_here
```

For the Supabase Edge Function, you'll need to set this in your Supabase project:

1. Go to your Supabase dashboard
2. Navigate to Settings → Edge Functions
3. Add the environment variable:
   - Name: `GOOGLE_CLOUD_API_KEY`
   - Value: Your Google Cloud API key

## Step 4: Deploy the Edge Function

Deploy the transcription Edge Function to Supabase:

```bash
npx supabase functions deploy transcribe-audio
```

## Step 5: Test the Integration

1. Start your development server: `npm run dev`
2. Go to the recording page
3. Record some audio and save it
4. The system will now use Google Speech-to-Text for real transcription!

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
