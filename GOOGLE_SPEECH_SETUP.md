# Google Speech-to-Text Setup Guide

This guide explains how to set up Google Cloud Speech-to-Text API for real transcription in Scribet, including both synchronous and asynchronous recognition with Google Cloud Storage.

## Overview

Scribet now supports two transcription modes:
- **Synchronous Recognition**: For audio files under 1 minute and 10 MB (faster, simpler)
- **Asynchronous Recognition**: For longer audio files up to 8 hours (requires Google Cloud Storage)

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the required APIs:
   - Go to APIs & Services → Library
   - Search for and enable "Cloud Speech-to-Text API"
   - Search for and enable "Cloud Storage API" (required for async transcription)

4. **For Asynchronous Transcription**: Create a Google Cloud Storage bucket:
   - Go to Cloud Storage → Buckets
   - Click "Create Bucket"
   - Choose a unique bucket name (e.g., `your-project-scribet-audio`)
   - Select a region close to your users
   - Choose "Standard" storage class
   - Set access control to "Uniform"
   - Click "Create"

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
4. Grant the following roles:
   - "Cloud Speech-to-Text API User"
   - "Storage Object Admin" (for async transcription)
5. Click "Done"
6. Click on the created service account
7. Go to the "Keys" tab
8. Click "Add Key" → "Create new key" → "JSON"
9. Download the JSON key file and store it securely

**Note**: The service account approach is required for asynchronous transcription to access Google Cloud Storage.

## Step 3: Configure Environment Variables

### Secure Backend Implementation (Recommended)
Add the following environment variables to your `.env.local` file:

```bash
# Google Cloud Speech-to-Text API Key (server-side only, secure)
GOOGLE_CLOUD_API_KEY=your_api_key_here

# For Asynchronous Transcription (Google Cloud Storage)
GCS_PROJECT_ID=your-gcp-project-id
GCS_BUCKET_NAME=your-bucket-name
GCS_KEY_FILE=./gcs-service-account.json
```

**Security Benefits**: 
- API key is only visible on the server
- No client-side exposure
- Better security for production use
- API key cannot be extracted from browser

### Google Cloud Storage Configuration

For asynchronous transcription, you need to configure Google Cloud Storage:

1. **Project ID**: Your Google Cloud Project ID
2. **Bucket Name**: The bucket you created in Step 1
3. **Service Account Key File**: The JSON file you downloaded

### Method 1: Using a Key File (Recommended)
1. **Place the JSON file in your project root**:
   - Copy your downloaded service account JSON file (e.g., `my-project-abc123.json`)
   - Rename it to something simple like `gcs-service-account.json`
   - Place it in your project root directory (same level as `package.json`)

2. **Add to .gitignore** (IMPORTANT for security):
   ```
   # Add this line to your .gitignore file
   gcs-service-account.json
   *.json
   ```

3. **Configure environment variables**:
   ```bash
   GCS_PROJECT_ID=my-project-12345
   GCS_BUCKET_NAME=my-project-scribet-audio
   GCS_KEY_FILE=./gcs-service-account.json
   ```

### Method 2: Using Inline Credentials (Alternative)
If you prefer to keep everything in environment variables:

Example `.env.local` configuration:
```bash
GCS_PROJECT_ID=my-project-12345
GCS_BUCKET_NAME=my-project-scribet-audio
GCS_CREDENTIALS={"type":"service_account","project_id":"my-project-12345","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"scribet@my-project-12345.iam.gserviceaccount.com","client_id":"...","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_x509_cert_url":"..."}
```

**Recommendation**: Use Method 1 (key file) as it's more secure and easier to manage.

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

## Transcription Modes

### Synchronous Recognition (Default for short audio)
- **Best for**: Audio under 1 minute and 10 MB
- **Advantages**: Faster processing, immediate results
- **Limitations**: File size and duration limits
- **Setup required**: Google Cloud API key only

### Asynchronous Recognition (For longer audio)
- **Best for**: Audio up to 8 hours and 1 GB
- **Advantages**: Handles longer recordings, better for lectures/meetings
- **Limitations**: Requires Google Cloud Storage setup, longer processing time
- **Setup required**: Google Cloud API key + Google Cloud Storage + Service Account

The system automatically chooses the appropriate mode based on audio duration:
- Audio ≤ 60 seconds: Synchronous recognition
- Audio > 60 seconds: Asynchronous recognition (if configured)

You can also force asynchronous mode by setting `useAsyncTranscription: true` in the transcription config.

| Method | Security | Setup Complexity | Best For | Async Support |
|--------|----------|------------------|----------|---------------|
| **API Key** | Medium | Simple | Development, short audio | No |
| **Service Account** | High | Moderate | Production, long audio | Yes |
| **OAuth 2.0** | High | Complex | User-facing applications | Yes |

**Recommendation**: 
- **Start with API Key** for development and testing with short audio
- **Upgrade to Service Account** for production and asynchronous transcription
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

1. Add your configuration to `.env.local`:
   ```bash
   # Required for both sync and async
   GOOGLE_CLOUD_API_KEY=your_actual_api_key_here
   
   # Required for async transcription only
   GCS_PROJECT_ID=your-gcp-project-id
   GCS_BUCKET_NAME=your-bucket-name
   GCS_KEY_FILE=./gcs-service-account.json
   ```

2. **Place your service account JSON file** in your project root and rename it to `gcs-service-account.json`

3. **Add to .gitignore** to prevent committing credentials:
   ```
   gcs-service-account.json
   ```

2. Restart your development server: `npm run dev`

3. Go to the recording page in your app

4. **Test Synchronous Mode**: Record short audio (under 1 minute)
   - The system will use synchronous Google Speech-to-Text

5. **Test Asynchronous Mode**: Record longer audio (over 1 minute) 
   - The system will automatically switch to asynchronous mode
   - Audio will be uploaded to Google Cloud Storage
   - Transcription will be processed in the background
   - Results will include automatic embeddings and chunking

**Note**: If the Google API call fails (due to network issues, API limits, etc.), the system will automatically fall back to mock transcription, so your app will always work.

## Processing Pipeline

When using asynchronous transcription, the complete pipeline includes:

1. **Audio Upload**: Audio file uploaded to Google Cloud Storage
2. **Transcription**: Google Speech-to-Text LongRunningRecognize processes the audio
3. **Text Processing**: Transcribed text is cleaned and formatted
4. **Chunking**: Text is split into optimal chunks (300-800 tokens with overlap)
5. **Embeddings**: Google Gemini generates embeddings for each chunk
6. **Storage**: Everything is stored in Supabase with proper indexing
7. **Cleanup**: Audio file is optionally deleted from GCS

## API Limits and Pricing

### Google Cloud Speech-to-Text
- **Synchronous**: Limited to 1 minute and 10 MB per request
- **Asynchronous**: Up to 480 minutes (8 hours) per request
- **Free tier**: 60 minutes per month
- **Pricing**: Check [Google Cloud Pricing](https://cloud.google.com/speech-to-text/pricing)

### Google Cloud Storage
- **Storage**: Pay for stored data (very minimal for temporary audio files)
- **Operations**: Pay per upload/download operation
- **Free tier**: 5 GB storage and operations quota
- **Pricing**: Check [Google Cloud Storage Pricing](https://cloud.google.com/storage/pricing)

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
