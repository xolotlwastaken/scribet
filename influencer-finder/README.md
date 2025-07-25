# Influencer Finder - AI-Powered Influencer Discovery

A Next.js web application that helps micro-SaaS founders discover and connect with relevant influencers using AI-powered semantic search, automated outreach message generation, and built-in CRM functionality.

## Features

- **Semantic Search**: Find influencers using natural language descriptions of your product
- **AI-Powered Matching**: Get AI-generated explanations for why each influencer is a good match
- **Smart Outreach**: Generate personalized outreach messages using Gemini AI
- **CRM Tracking**: Track outreach status and manage influencer relationships
- **Secure Authentication**: Supabase Auth with Row Level Security

## Tech Stack

- **Frontend**: Next.js 15, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Vector Search + Auth)
- **AI**: Google Gemini API for embeddings and content generation
- **UI Components**: Radix UI primitives with custom styling

## Prerequisites

- Node.js 18+
- A Supabase project with the vector extension enabled
- Google Gemini API key
- Access to the x-scraper-backend database (for influencer data)

## Setup Instructions

### 1. Environment Configuration

Create a `.env.local` file in the project root:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Database Setup

Run the CRM migration in your Supabase SQL editor:

```bash
# Run the migration file
supabase/migrations/20250126_crm_tables.sql
```

This creates:

- `user_outreach` table for tracking outreach efforts
- Row Level Security policies
- Required indexes and triggers

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## Development Commands

```bash
# Development server
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Building
npm run build
```

## License

MIT License
