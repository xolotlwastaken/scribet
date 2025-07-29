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

Run the migrations in your Supabase SQL editor:

```bash
# Run the CRM and Reddit enrichment migrations
supabase/migrations/20250126_crm_tables.sql
supabase/migrations/add_reddit_enrichment_fields.sql
supabase/migrations/remove_redundant_reddit_fields.sql
```

These migrations create and update:

- `user_outreach` table for tracking outreach efforts
- `influencers` table with Reddit enrichment fields:
  - `reddit_account_age` (integer): Reddit account age in years
  - `reddit_karma` (integer): Total Reddit karma
  - `reddit_top_subreddits` (text[]): Top subreddits posted to
  - `reddit_engagement_upvotes` (integer): Total upvotes on recent posts
  - `reddit_engagement_comments` (integer): Total comments on recent posts
  - `reddit_engagement_awards` (integer): Total awards on recent posts
- `influencer_reddit_posts` table: Stores top Reddit posts for each influencer
- Row Level Security policies
- Required indexes and triggers

**Note:** Redundant fields like `reddit_bio` and `reddit_niche_topics` have been removed. Use the main `bio` and `topics` columns for all sources.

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

## Project Structure & Contribution Guide

### Folder Layout

- `src/app/` - Next.js app directory (routes, pages, API endpoints)
  - `app/` - Frontend pages and layouts
  - `api/` - API routes (e.g., `/api/reddit-scrape`)
- `src/components/` - Reusable React components
- `src/lib/` - Shared libraries and utilities
  - `reddit/` - Reddit scraping and verification logic
  - `supabase/` - Supabase client and helpers
  - `gemini/` - Google Gemini API integration
- `src/types/` - TypeScript types and database schema
- `supabase/migrations/` - SQL migration files for Supabase

### Adding New Features

- **Frontend Pages:**
  - Add new pages under `src/app/` (e.g., `src/app/onboarding/influencer/page.tsx`)
- **API Routes:**
  - Add new endpoints under `src/app/api/` (e.g., `src/app/api/new-feature/route.ts`)
- **Database Schema:**
  - Add or update migration files in `supabase/migrations/` and update types in `src/types/database.ts`
- **Types:**
  - Define or extend types in `src/types/`
- **Shared Logic:**
  - Place reusable logic in `src/lib/` (e.g., API clients, scraping, utilities)

### Developer Tips

- Use `npm run type-check` and `npm run lint` to ensure code quality.
- Keep migrations and types in sync with the database.
- Use environment variables for all secrets and API keys.
- Follow the existing folder and naming conventions for consistency.

For questions or contributions, open an issue or pull request.
