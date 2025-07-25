# Project Requirements Plan: Influencer Finder Web App

## Purpose
Build a modern, responsive Next.js web application that helps micro-SaaS founders discover and reach out to relevant influencers using semantic search, AI-powered content generation, and a built-in CRM system.

## Core Principles
1. **Context is King**: Include ALL necessary documentation, examples, and caveats
2. **Validation Loops**: Provide executable tests/lints the AI can run and fix
3. **Information Dense**: Use keywords and patterns from the codebase
4. **Progressive Success**: Start simple, validate, then enhance

---

## Goal
Create a production-ready Next.js 15 web application where micro-SaaS founders can:
- Input product descriptions to find semantically relevant influencers
- View ranked influencers with AI-generated match rationale
- Draft personalized outreach messages using Gemini AI
- Track outreach status in a simple CRM interface
- Manage authentication and user sessions securely

## Why
- **Business value**: Streamlines influencer outreach for micro-SaaS founders
- **Market need**: Reduces manual research time for finding relevant influencers
- **Problems solved**: Automates discovery, personalization, and tracking of influencer relationships

## What
A Next.js web application with:
- Semantic search interface using Supabase vector similarity
- AI-powered influencer matching with explanations
- Gemini-based outreach message generation
- Simple CRM for tracking outreach status
- Secure authentication and user-specific data

### Success Criteria
- [ ] Users can search for influencers using natural language descriptions
- [ ] Vector similarity search returns relevant influencer matches
- [ ] AI generates compelling match rationale for each influencer
- [ ] Gemini creates personalized outreach messages
- [ ] CRM tracks outreach status per user with RLS
- [ ] Authentication works seamlessly with Supabase Auth
- [ ] Application is mobile-responsive and performant
- [ ] All TypeScript types are properly defined
- [ ] Tests pass and code meets quality standards

## All Needed Context

### Documentation & References
```yaml
# MUST READ - Include these in your context window
- url: https://nextjs.org/docs
  why: Next.js 15 App Router patterns, Server Components, Actions
  
- url: https://supabase.com/docs/guides/ai/vector
  why: Vector search implementation and best practices
  
- url: https://supabase.com/docs/guides/auth/auth-helpers/nextjs
  why: Next.js auth integration patterns with @supabase/auth-helpers-nextjs
  
- url: https://ai.google.dev/gemini-api/docs
  why: Gemini API integration for content generation
  
- url: https://supabase.com/docs/guides/auth/row-level-security
  why: RLS policies for user-specific CRM data
  
- url: https://tailwindcss.com/docs
  why: Modern, responsive UI components
  
- repo: https://github.com/w3labkr/nextjs14-supabase-dashboard
  why: Clean Next.js + Supabase architecture patterns
  
- repo: https://github.com/imbhargav5/nextbase-nextjs-supabase-starter
  why: Next.js 13+ Supabase boilerplate with TypeScript
  
- repo: https://github.com/async-labs/saas
  why: State management and auth patterns for SaaS apps
```

### Backend Database Schema Context
From `x-scraper-backend/scripts/setup_database.sql`:
```sql
-- Influencers table (READ-ONLY for frontend)
CREATE TABLE influencers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(255) UNIQUE NOT NULL,
    display_name VARCHAR(255),
    bio TEXT,
    bio_embedding VECTOR(768), -- Gemini text-embedding-004 dimensions
    follower_count INTEGER,
    following_count INTEGER,
    tweet_count INTEGER,
    verified BOOLEAN DEFAULT FALSE,
    location VARCHAR(255),
    profile_image_url TEXT,
    banner_image_url TEXT,
    topics TEXT[], -- Array of extracted topics
    engagement_metrics JSONB,
    last_scraped_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Vector similarity search function
CREATE OR REPLACE FUNCTION match_influencers(
    query_embedding VECTOR(768),
    match_threshold FLOAT DEFAULT 0.8,
    match_count INT DEFAULT 10
)
RETURNS TABLE (
    id UUID,
    username VARCHAR(255),
    display_name VARCHAR(255),
    bio TEXT,
    follower_count INTEGER,
    verified BOOLEAN,
    topics TEXT[],
    similarity FLOAT
);
```

### Backend Data Models Context
From `x-scraper-backend/src/storage/models.py`:
```python
class DatabaseInfluencer(BaseModel):
    id: Optional[UUID] = None
    username: str
    display_name: Optional[str] = None
    bio: Optional[str] = None
    bio_embedding: Optional[List[float]] = None
    follower_count: Optional[int] = None
    following_count: Optional[int] = None
    tweet_count: Optional[int] = None
    verified: bool = False
    location: Optional[str] = None
    profile_image_url: Optional[str] = None
    banner_image_url: Optional[str] = None
    topics: List[str] = Field(default_factory=list)
    engagement_metrics: Optional[Dict[str, Any]] = None
```

### Environment Configuration
Required `.env.local` variables:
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

## Implementation Blueprint

### 1. Project Structure
```bash
influencer-finder-app/
├── src/
│   ├── app/                     # Next.js 15 App Router
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── page.tsx            # Landing/Search page
│   │   ├── auth/
│   │   │   ├── callback/
│   │   │   │   └── page.tsx    # Auth callback handler
│   │   │   ├── login/
│   │   │   │   └── page.tsx    # Login page
│   │   │   └── signup/
│   │   │       └── page.tsx    # Signup page
│   │   ├── dashboard/
│   │   │   ├── page.tsx        # Search interface
│   │   │   ├── influencers/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx # Influencer details
│   │   │   └── crm/
│   │   │       └── page.tsx    # CRM interface
│   │   └── api/
│   │       ├── search/
│   │       │   └── route.ts    # Vector search endpoint
│   │       ├── generate-message/
│   │       │   └── route.ts    # Gemini message generation
│   │       └── crm/
│   │           ├── route.ts    # CRM operations
│   │           └── [id]/
│   │               └── route.ts # Update outreach status
│   ├── components/             # Reusable UI components
│   │   ├── ui/                # Shadcn/ui components
│   │   ├── auth/
│   │   │   ├── AuthButton.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── search/
│   │   │   ├── SearchForm.tsx
│   │   │   ├── InfluencerCard.tsx
│   │   │   └── SearchResults.tsx
│   │   ├── crm/
│   │   │   ├── OutreachTracker.tsx
│   │   │   └── StatusBadge.tsx
│   │   └── layout/
│   │       ├── Header.tsx
│   │       ├── Navigation.tsx
│   │       └── Footer.tsx
│   ├── lib/                   # Utility functions and configs
│   │   ├── supabase/
│   │   │   ├── client.ts      # Browser client
│   │   │   ├── server.ts      # Server client
│   │   │   └── middleware.ts  # Auth middleware
│   │   ├── gemini/
│   │   │   └── client.ts      # Gemini API client
│   │   ├── utils.ts           # Utility functions
│   │   └── validations.ts     # Zod schemas
│   ├── types/                 # TypeScript type definitions
│   │   ├── database.ts        # Supabase generated types
│   │   ├── influencer.ts      # Influencer-related types
│   │   └── crm.ts            # CRM-related types
│   └── hooks/                 # Custom React hooks
│       ├── useAuth.ts
│       ├── useInfluencerSearch.ts
│       └── useCRM.ts
├── supabase/
│   ├── config.toml
│   └── migrations/
│       └── 20250125_crm_tables.sql
├── public/                    # Static assets
├── .env.local.example
├── .env.local
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.mjs
└── README.md
```

### 2. Database Schema Extensions
New tables for CRM functionality:
```sql
-- User outreach tracking
CREATE TABLE user_outreach (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    influencer_id UUID NOT NULL REFERENCES influencers(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'replied', 'ignored', 'interested')),
    message_content TEXT,
    notes TEXT,
    contacted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, influencer_id)
);

-- RLS policies
ALTER TABLE user_outreach ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only access their own outreach data" ON user_outreach
    FOR ALL USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_user_outreach_user_id ON user_outreach(user_id);
CREATE INDEX idx_user_outreach_status ON user_outreach(status);
CREATE INDEX idx_user_outreach_updated ON user_outreach(updated_at DESC);
```

### 3. TypeScript Type Definitions

#### `src/types/database.ts`
```typescript
// Generate with: supabase gen types typescript --project-id <project-ref> > src/types/database.ts
export type Database = {
  public: {
    Tables: {
      influencers: {
        Row: {
          id: string
          username: string
          display_name: string | null
          bio: string | null
          bio_embedding: number[] | null
          follower_count: number | null
          following_count: number | null
          tweet_count: number | null
          verified: boolean
          location: string | null
          profile_image_url: string | null
          banner_image_url: string | null
          topics: string[] | null
          engagement_metrics: Json | null
          last_scraped_at: string
          created_at: string
          updated_at: string
        }
        Insert: never // Read-only table for frontend
        Update: never // Read-only table for frontend
      }
      user_outreach: {
        Row: {
          id: string
          user_id: string
          influencer_id: string
          status: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content: string | null
          notes: string | null
          contacted_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          influencer_id: string
          status?: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content?: string | null
          notes?: string | null
          contacted_at?: string | null
        }
        Update: {
          status?: 'draft' | 'sent' | 'replied' | 'ignored' | 'interested'
          message_content?: string | null
          notes?: string | null
          contacted_at?: string | null
        }
      }
    }
    Functions: {
      match_influencers: {
        Args: {
          query_embedding: number[]
          match_threshold?: number
          match_count?: number
        }
        Returns: {
          id: string
          username: string
          display_name: string | null
          bio: string | null
          follower_count: number | null
          verified: boolean
          topics: string[] | null
          similarity: number
        }[]
      }
    }
  }
}
```

#### `src/types/influencer.ts`
```typescript
import { Database } from './database'

export type Influencer = Database['public']['Tables']['influencers']['Row']

export interface InfluencerSearchResult extends Influencer {
  similarity: number
  matchReason?: string
}

export interface SearchFormData {
  query: string
  minFollowers?: number
  maxFollowers?: number
  verified?: boolean
  topics?: string[]
}

export interface InfluencerWithOutreach extends Influencer {
  outreach?: OutreachRecord
}
```

#### `src/types/crm.ts`
```typescript
import { Database } from './database'

export type OutreachRecord = Database['public']['Tables']['user_outreach']['Row']
export type OutreachInsert = Database['public']['Tables']['user_outreach']['Insert']
export type OutreachUpdate = Database['public']['Tables']['user_outreach']['Update']

export interface OutreachStats {
  total: number
  draft: number
  sent: number
  replied: number
  interested: number
  responseRate: number
}
```

### 4. Core Implementation Components

#### `src/lib/supabase/client.ts`
```typescript
import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/database'

export const createClient = () =>
  createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
```

#### `src/lib/supabase/server.ts`
```typescript
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { Database } from '@/types/database'

export const createClient = () => {
  const cookieStore = cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options })
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: '', ...options })
        },
      },
    }
  )
}
```

#### `src/lib/gemini/client.ts`
```typescript
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export const textModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
export const embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' })

export async function generateEmbedding(text: string): Promise<number[]> {
  const result = await embeddingModel.embedContent(text)
  return result.embedding.values
}

export async function generateMatchReason(
  productDescription: string,
  influencerBio: string,
  topics: string[]
): Promise<string> {
  const prompt = `
You are an expert at matching micro-SaaS products with relevant influencers.

Product: ${productDescription}
Influencer Bio: ${influencerBio}
Influencer Topics: ${topics.join(', ')}

Explain in 2-3 sentences why this influencer would be a good match for promoting this product. Focus on audience alignment, topic relevance, and potential value for both parties.
`

  const result = await textModel.generateContent(prompt)
  return result.response.text()
}

export async function generateOutreachMessage(
  productDescription: string,
  influencerName: string,
  influencerBio: string,
  userNotes?: string
): Promise<string> {
  const prompt = `
Write a personalized outreach message to an influencer for a micro-SaaS product.

Product: ${productDescription}
Influencer: ${influencerName}
Their Bio: ${influencerBio}
Additional Context: ${userNotes || 'None'}

Write a concise, personalized message that:
- Addresses them by name
- Shows you've researched their content
- Clearly explains the product value
- Proposes specific collaboration
- Keeps it under 150 words
- Sounds authentic, not overly salesy

Return only the message text, no subject line or extra formatting.
`

  const result = await textModel.generateContent(prompt)
  return result.response.text()
}
```

#### `src/app/api/search/route.ts`
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateEmbedding, generateMatchReason } from '@/lib/gemini/client'
import { z } from 'zod'

const searchSchema = z.object({
  query: z.string().min(1),
  limit: z.number().min(1).max(50).default(10),
  threshold: z.number().min(0).max(1).default(0.7),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { query, limit, threshold } = searchSchema.parse(body)

    // Generate embedding for search query
    const embedding = await generateEmbedding(query)

    // Perform vector search
    const supabase = createClient()
    const { data: matches, error } = await supabase.rpc('match_influencers', {
      query_embedding: embedding,
      match_count: limit,
      match_threshold: threshold,
    })

    if (error) {
      console.error('Search error:', error)
      return NextResponse.json({ error: 'Search failed' }, { status: 500 })
    }

    // Generate match reasons for top results
    const resultsWithReasons = await Promise.all(
      matches.map(async (influencer) => {
        try {
          const matchReason = await generateMatchReason(
            query,
            influencer.bio || '',
            influencer.topics || []
          )
          return { ...influencer, matchReason }
        } catch (error) {
          console.error('Failed to generate match reason:', error)
          return { ...influencer, matchReason: 'Good match based on content similarity.' }
        }
      })
    )

    return NextResponse.json({ results: resultsWithReasons })
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
```

#### `src/components/search/SearchForm.tsx`
```typescript
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Loader2, Search } from 'lucide-react'

interface SearchFormProps {
  onSearch: (query: string) => void
  isLoading: boolean
}

export function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [query, setQuery] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      onSearch(query.trim())
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="search-query">
            Describe your product or target audience
          </Label>
          <Input
            id="search-query"
            type="text"
            placeholder="e.g., 'productivity app for developers' or 'fitness tracking for runners'"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full"
            disabled={isLoading}
          />
        </div>
        <Button
          type="submit"
          disabled={!query.trim() || isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Searching...
            </>
          ) : (
            <>
              <Search className="mr-2 h-4 w-4" />
              Find Influencers
            </>
          )}
        </Button>
      </form>
    </Card>
  )
}
```

### 5. Data Flow Architecture

1. **Search Flow**:
   ```
   User Input → Gemini Embedding → Supabase Vector Search → Results + AI Rationale
   ```

2. **Message Generation Flow**:
   ```
   Influencer + Product Description → Gemini Prompt → Personalized Message
   ```

3. **CRM Flow**:
   ```
   User Actions → Supabase RLS → User-specific Outreach Records
   ```

### 6. Authentication & Security

- Use `@supabase/auth-helpers-nextjs` for seamless auth integration
- Implement RLS policies for user-specific CRM data
- Server-side API routes for sensitive operations
- Client-side auth state management with custom hooks

### 7. Performance Optimizations

- Server Components for initial data loading
- Client Components only where interactivity is needed
- Streaming responses for search results
- Optimistic updates for CRM actions
- Image optimization for influencer profile pictures

## Validation Gates (Executable Steps)

### Development Commands
```bash
# Setup and dependencies
npm create next-app@latest influencer-finder --typescript --tailwind --eslint --app --src-dir
cd influencer-finder
npm install @supabase/supabase-js @supabase/ssr @google/generative-ai
npm install @radix-ui/react-* class-variance-authority clsx tailwind-merge
npm install zod react-hook-form @hookform/resolvers
npm install lucide-react

# Development server
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Building
npm run build

# Testing (after adding tests)
npm run test
```

### Database Setup Commands
```bash
# Initialize Supabase (if needed)
npx supabase init

# Generate TypeScript types
npx supabase gen types typescript --project-id YOUR_PROJECT_REF > src/types/database.ts

# Run migrations
npx supabase db push
```

### Quality Validation Steps
1. **Type Safety**: `npm run type-check` passes without errors
2. **Linting**: `npm run lint` passes without warnings
3. **Build**: `npm run build` completes successfully
4. **Auth Flow**: Login/logout works correctly
5. **Search**: Vector search returns relevant results
6. **AI Generation**: Match reasons and messages generate properly
7. **CRM**: Outreach tracking saves and displays correctly
8. **Responsive**: UI works on mobile and desktop
9. **Performance**: Page load times under 3 seconds

## ✅ Quality Checklist

- [ ] Includes all relevant context and documentation from `INITIAL.md`
- [ ] References existing database schema and models from `x-scraper-backend`
- [ ] Follows Next.js 15 App Router patterns from example repositories
- [ ] Implements proper Supabase auth with RLS policies
- [ ] Uses Gemini API for embedding generation and content creation
- [ ] Defines comprehensive TypeScript types and interfaces
- [ ] Covers error handling and loading states throughout
- [ ] Includes validation commands for continuous integration
- [ ] Provides clear component structure and data flow
- [ ] Addresses mobile responsiveness and performance
- [ ] Implements proper security practices
- [ ] Contains detailed implementation examples for core features

## Known Gotchas & Important Notes

1. **Vector Dimensions**: Ensure Gemini embeddings (768 dimensions) match database schema
2. **RLS Policies**: Test that users can only access their own CRM data
3. **API Rate Limits**: Implement proper error handling for Gemini API limits
4. **Embedding Generation**: Cache embeddings when possible to reduce API calls
5. **Auth Middleware**: Ensure protected routes redirect to login properly
6. **TypeScript**: Generate fresh Supabase types after any schema changes
7. **Environment Variables**: All required env vars must be set for app to function
8. **CORS**: Ensure Supabase allows requests from your domain
9. **Mobile Performance**: Test vector search performance on slower connections
10. **Error Boundaries**: Implement React error boundaries for graceful failure handling

## Scoring

**Confidence Level: 9/10**

This PRP provides comprehensive context, clear implementation paths, and addresses all major technical requirements. The detailed type definitions, component structure, and validation steps should enable successful one-pass implementation. The slight uncertainty (1 point deducted) comes from potential edge cases in vector search performance and Gemini API rate limiting that may require iteration during implementation.
