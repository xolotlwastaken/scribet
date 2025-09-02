## FEATURE:

  - Uses Google Gemini to extract semantic concepts from the input.
  - Converts this to a vector embedding and performs a similarity search in Supabase vector store (pre-populated by the scraper).
  - Displays a ranked list of influencers with rationale for each match.
  - Allows drafting/editing of outreach messages with Gemini.
  - Tracks outreach status in a simple built-in CRM.


## EXAMPLES:
[# Initial Prompt: Scribet MVP

## Overview
Scribet is a web application built with React and Next.js, leveraging Supabase for authentication, database, and vector storage. The app enables users to record audio, transcribe speech to text, organize transcripts, and interact with their data through a folder-scoped RAG (Retrieval-Augmented Generation) chat interface.

## Key Features

### 1. Authentication & Accounts
- Email/password sign up, sign in, and sign out using Supabase Auth
- Email verification required before enabling recording and chat
- Password reset functionality

**Reference:**
- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)

### 2. In-App Audio Recording
- Start, stop, and pause recording in the browser
- Display recording duration and a simple level meter
- Stream audio chunks to the backend for near real-time transcription

**Reference:**
- [MediaRecorder API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)

### 3. Automatic Speech Recognition (ASR)
- Speech-to-text (English) with partial and final results
- Timestamps for each segment
- Target WER ≤ 12% on clean lecture audio
- Uses Google Cloud Speech-to-Text for ASR

**Reference:**
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Google Cloud Speech-to-Text](https://cloud.google.com/speech-to-text)

### 4. Chunking & Vectorization
- Segment transcripts into ~300–800 tokens with 15–20% overlap
- Generate embeddings and upsert into Supabase Vector with metadata
- Uses Google Gemini for text embeddings and semantic chunking

**Reference:**
- [Supabase Vector Documentation](https://supabase.com/docs/guides/ai/vector)
- [Google Gemini Embeddings](https://ai.google.dev/gemini-api/docs/embeddings)

### 5. Transcript Management
- View past recordings and transcripts
- Filter by folder and search by title
- Read-only transcript view with timestamps

### 6. Folder Organization
- Create, rename, and delete folders
- Assign/move transcripts between folders
- Reindex affected chunks on move

### 7. Folder-Scoped RAG Chat
- Conversational UI scoped to selected folder
- Answers include ≥ 3 citations with transcript title and clickable timestamps
- Retrieval and generation using vector similarity (top-k)
- Confidence indicator based on retrieval score
- Uses Google Gemini for retrieval-augmented generation (RAG) and chat

**Reference:**
- [Supabase Vector Search](https://supabase.com/docs/guides/ai/vector)
- [RAG Pattern (Google Gemini)](https://ai.google.dev/gemini-api/docs/retrieval-augmented-generation)

---

## External Documentation
- Supabase: https://supabase.com/docs
- Next.js: https://nextjs.org/docs
- React: https://react.dev/learn
- Google Gemini: https://ai.google.dev/
- Google Cloud Speech-to-Text: https://cloud.google.com/speech-to-text
- MediaRecorder API: https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder

---

## Notes
- All features should be implemented with a focus on responsiveness and near real-time feedback.
- Supabase will be used for authentication, database, and vector storage.
- The application should be designed for extensibility and future integration with additional AI models or data sources.
]


