# Project Requirements Plan: Influencer Outreach Feature

## Purpose

Enable brands and businesses to initiate, track, and manage outreach to recommended influencers directly within the InfluencerFinder web app, with real-time status updates, notifications, and CRM integration for both parties.

## Core Principles

1. **Context is King**: Include all relevant documentation, schema, and code references
2. **Validation Loops**: Provide executable tests/lints for robust implementation
3. **Information Dense**: Use codebase keywords, types, and patterns
4. **Progressive Success**: Start simple, validate, then enhance

---

## Goal

Create a seamless outreach workflow where business users can:

- Select recommended influencers and send personalized outreach messages
- Track outreach status and history in their CRM dashboard
- Receive real-time notifications of influencer responses
- View and manage all outreach records and statuses
- Ensure influencers can respond, accept, or reject proposals in their own dashboard

## Why

- **Business value**: Streamlines influencer engagement and relationship management
- **Market need**: Reduces manual tracking and communication overhead
- **Problems solved**: Automates outreach, status tracking, and notification for both brands and influencers

## What

A Next.js 15 feature set with:

- Outreach message form and workflow for business users
- CRM dashboard integration for outreach history and status
- Real-time notifications for influencers and businesses
- API routes for outreach creation, status updates, and notifications
- Secure, privacy-focused communication and data handling

### Success Criteria

- [ ] Businesses can send outreach messages to selected influencers
- [ ] Outreach records are created and linked to both business and influencer profiles
- [ ] Status updates (sent, accepted, rejected, negotiating) are tracked and synchronized
- [ ] Influencers receive in-app notifications and can respond to outreach
- [ ] CRM dashboards reflect real-time outreach status and history
- [ ] All TypeScript types/interfaces are properly defined
- [ ] Tests pass and code meets quality standards

## All Needed Context

### Documentation & References

```yaml
- url: https://nextjs.org/docs
  why: Next.js 15 App Router, Server Components, API routes
- url: https://supabase.com/docs/guides/database
  why: Supabase schema, RLS, and API integration
- url: https://supabase.com/docs/guides/auth/auth-helpers/nextjs
  why: Auth integration and user context
- url: https://tailwindcss.com/docs
  why: UI components and responsive design
- file: initial-prompts/influencer-outreach-initial-prompt.md
  why: Feature description and requirements
- file: initial-prompts/crm-dashboard-prompt.md
  why: CRM dashboard structure and schema
- file: initial-prompts/influencer-recommendation-initial-prompt.md
  why: Influencer matching logic and data flow
```

### Backend Database Schema Context

```sql
-- Existing user_outreach table (from 20250126_crm_tables.sql)
CREATE TABLE IF NOT EXISTS user_outreach (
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
CREATE INDEX IF NOT EXISTS idx_user_outreach_user_id ON user_outreach(user_id);
CREATE INDEX IF NOT EXISTS idx_user_outreach_status ON user_outreach(status);
CREATE INDEX IF NOT EXISTS idx_user_outreach_updated ON user_outreach(updated_at DESC);
```

### TypeScript Type Definitions

#### `src/types/database.ts` (Existing)

```typescript
export interface Database {
  public: {
    Tables: {
      user_outreach: {
        Row: {
          id: string;
          user_id: string;
          influencer_id: string;
          status: "draft" | "sent" | "replied" | "ignored" | "interested";
          message_content: string | null;
          notes: string | null;
          contacted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          influencer_id: string;
          status?: "draft" | "sent" | "replied" | "ignored" | "interested";
          message_content?: string | null;
          notes?: string | null;
          contacted_at?: string | null;
        };
        Update: {
          status?: "draft" | "sent" | "replied" | "ignored" | "interested";
          message_content?: string | null;
          notes?: string | null;
          contacted_at?: string | null;
        };
      };
    };
  };
}
```

#### `src/types/collaboration.ts` (Existing)

```typescript
export interface CollaborationRequest {
  id: string;
  from_user_id: string; // Brand user
  to_influencer_id: string; // Influencer profile
  message: string;
  collaboration_type: string;
  proposed_rate?: number;
  status: "pending" | "accepted" | "declined" | "negotiating";
  response_message?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCollaborationRequest {
  to_influencer_id: string;
  message: string;
  collaboration_type: string;
  proposed_rate?: number;
}
```

### Environment Configuration

Required `.env.local` variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Implementation Blueprint

### 1. Project Structure

```
influencer-finder/
├── src/
│   ├── app/
│   │   ├── dashboard/
│   │   │   ├── brand/
│   │   │   │   ├── page.tsx            # Brand dashboard with CRM
│   │   │   │   └── [id]/page.tsx       # Individual brand profile
│   │   │   └── influencer/
│   │   │       └── page.tsx            # Influencer dashboard with notifications
│   │   ├── api/
│   │   │   ├── outreach/
│   │   │   │   ├── route.ts            # Outreach creation and status update
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts        # Individual outreach record operations
│   │   │   ├── business-profiles/      # Existing API
│   │   │   ├── generate-message/       # Existing API
│   │   │   └── webhooks/               # Existing API
│   ├── components/
│   │   ├── brand/
│   │   │   ├── OutreachForm.tsx        # Form for sending outreach messages
│   │   │   └── BrandProfileSidebar.tsx # Existing component
│   │   ├── influencer/
│   │   │   └── OutreachNotification.tsx # Notification and response UI
│   │   ├── crm/
│   │   │   ├── CRMDashboard.tsx        # Existing CRM dashboard
│   │   │   ├── InfluencerStatusCard.tsx # Existing status card
│   │   │   ├── OutreachTracker.tsx     # Enhanced outreach tracking
│   │   │   └── StatusUpdateDialog.tsx  # Existing status dialog
│   │   ├── search/
│   │   │   ├── SearchResults.tsx       # Existing search results
│   │   │   └── InfluencerCard.tsx      # Existing influencer cards
│   │   └── ui/                         # Existing UI components
│   ├── types/
│   │   ├── database.ts                 # Existing with user_outreach table
│   │   ├── collaboration.ts            # Existing collaboration types
│   │   ├── influencer.ts               # Existing influencer types
│   │   └── businessProfile.ts          # Existing business profile types
│   ├── hooks/
│   │   ├── useCRMData.ts              # Existing CRM data hook
│   │   └── useInfluencerSearch.ts      # Existing search hook
│   └── lib/
│       ├── supabase/                   # Existing Supabase integration
│       └── utils/                      # Existing utilities
```

### 2. Data Flow Architecture

1. **Outreach Flow**:
   ```
   Brand user selects influencer(s) → OutreachForm → API /api/outreach → user_outreach table → CRM dashboard
   ```
2. **Notification Flow**:
   ```
   Outreach record created/updated → Notification sent to influencer → Influencer responds → Status updated → Brand notified
   ```
3. **CRM Integration**:
   ```
   Outreach status changes → CRMDashboard updates → Real-time sync using existing useCRMData hook
   ```
4. **Existing Integration Points**:
   ```
   Search Results → InfluencerCard → AddToCRMButton → OutreachForm → Status tracking
   ```

### 3. Core Implementation Components

#### `src/components/brand/OutreachForm.tsx` (New)

```typescript
// Form component for brand users to compose and send outreach messages
// Integrates with existing InfluencerCard and search results
// Uses Supabase client to insert into user_outreach table
// Handles message validation, character limits, and submission states
```

#### `src/components/influencer/OutreachNotification.tsx` (New)

```typescript
// Notification UI for influencers to view and respond to outreach
// Displays incoming collaboration requests from user_outreach table
// Allows status updates (replied, interested, ignored)
// Integrates with existing influencer dashboard
```

#### `src/app/api/outreach/route.ts` (Enhance Existing)

```typescript
// API route for creating outreach records and updating status
// POST: Create new outreach entry in user_outreach table
// PUT: Update status, notes, and response messages
// Implements proper RLS policies and error handling
```

#### `src/components/crm/OutreachTracker.tsx` (Enhance Existing)

```typescript
// Enhanced version of existing CRMDashboard components
// Displays outreach history and status for brand users
// Real-time updates using existing useCRMData hook
// Integrates with StatusUpdateDialog for manual status updates
```

#### `src/hooks/useCRMData.ts` (Enhance Existing)

```typescript
// Extend existing hook to include outreach-specific functionality
// Add methods for sending outreach, updating status
// Maintain existing relationship tracking capabilities
// Add real-time subscriptions for outreach status changes
```

### 4. Error Handling, Validation, Loading States

- Validate outreach message input (length, content)
- Handle API errors and display user-friendly messages
- Show loading indicators for API calls and status updates
- Ensure real-time updates (Supabase subscriptions or polling)
- Implement optimistic UI updates for status changes

### 5. Ordered Actionable Tasks

1. **Enhance OutreachForm component for brand users**

   - Create new form component in `src/components/brand/OutreachForm.tsx`
   - Integrate with existing InfluencerCard component for direct outreach
   - Add to brand dashboard and search results

2. **Build/enhance API route for outreach operations**

   - Implement `src/app/api/outreach/route.ts` for CRUD operations
   - Ensure proper integration with existing `user_outreach` table
   - Add proper error handling and validation

3. **Extend existing CRM dashboard for outreach tracking**

   - Enhance `src/components/crm/CRMDashboard.tsx` with outreach features
   - Utilize existing `useCRMData` hook for data management
   - Integrate with existing `StatusUpdateDialog` component

4. **Implement notification system for influencers**

   - Create `src/components/influencer/OutreachNotification.tsx`
   - Add to existing influencer dashboard at `src/app/dashboard/influencer/page.tsx`
   - Implement real-time notifications using Supabase subscriptions

5. **Build influencer response UI and API**

   - Add response handling to outreach API routes
   - Create UI components for influencer interaction
   - Integrate with existing influencer dashboard structure

6. **Synchronize status updates across dashboards**

   - Enhance existing `useCRMData` hook for real-time updates
   - Ensure both brand and influencer dashboards stay in sync
   - Implement optimistic UI updates

7. **Add comprehensive error handling and loading states**

   - Use existing UI components (toast, loading states)
   - Implement proper error boundaries
   - Add form validation and submission states

8. **Test end-to-end flow for both user types**
   - Test outreach creation from brand perspective
   - Test notification and response from influencer perspective
   - Verify CRM dashboard updates and real-time sync

## Validation Gates (Executable Steps)

### Development Commands

```bash
# Navigate to the influencer-finder directory
cd influencer-finder

# Install dependencies
npm install

# Development and validation commands
npm run dev
npm run lint
npm run type-check
npm run build
npm test

# Supabase commands
npx supabase db push
npx supabase gen types typescript --project-id YOUR_PROJECT_REF > src/types/database.ts
```

- Manual test: Send outreach from brand dashboard, verify notifications in influencer dashboard, update status, check CRM sync

### Database Setup Commands

```bash
# Navigate to influencer-finder directory
cd influencer-finder

# Push existing migrations (user_outreach table already exists)
npx supabase db push

# Generate updated TypeScript types
npx supabase gen types typescript --project-id YOUR_PROJECT_REF > src/types/database.ts

# Reset database if needed (caution: will delete data)
npx supabase db reset
```

### Quality Validation Steps

1. **Type Safety**: `npm run type-check` passes without errors
2. **Linting**: `npm run lint` passes without warnings
3. **Build**: `npm run build` completes successfully
4. **Outreach Flow**:
   - Brand user can send outreach from search results and CRM
   - Outreach records are properly created in `user_outreach` table
   - Brand dashboard shows outreach status and history
5. **Notification System**:
   - Influencers receive notifications for new outreach
   - Influencer dashboard displays pending and historical outreach
6. **Status Management**:
   - Status updates (replied, interested, ignored) work correctly
   - Changes are reflected in both brand and influencer dashboards
7. **CRM Integration**:
   - Existing CRM functionality is preserved and enhanced
   - Real-time updates work using existing `useCRMData` hook
8. **Responsive**: UI works on mobile and desktop using existing responsive design
9. **Performance**: Page load times under 3 seconds, leveraging existing optimizations

## ✅ Quality Checklist

- [ ] Includes all relevant context and documentation from initial prompt and CRM/recommendation prompts
- [ ] References existing database schema and models
- [ ] Follows Next.js 15 App Router and API route patterns
- [ ] Implements proper Supabase RLS policies
- [ ] Defines comprehensive TypeScript types and interfaces
- [ ] Covers error handling and loading states throughout
- [ ] Includes validation commands for continuous integration
- [ ] Provides clear component structure and data flow
- [ ] Addresses mobile responsiveness and performance
- [ ] Implements proper security and privacy practices
- [ ] Contains detailed implementation examples for core features

## Known Gotchas & Important Notes

1. **Existing Database Schema**: The `user_outreach` table already exists with different status values (`draft`, `sent`, `replied`, `ignored`, `interested`) than originally planned
2. **RLS Policies**: Test that existing RLS policies work correctly for both brand and influencer access patterns
3. **Status Sync**: Leverage existing `useCRMData` hook for real-time updates instead of building new subscription logic
4. **Integration Points**: Ensure new outreach features integrate seamlessly with existing CRM dashboard and search components
5. **TypeScript**: Use existing type definitions in `src/types/database.ts` and `src/types/collaboration.ts`
6. **Environment Variables**: All required env vars are already configured for the existing app
7. **Mobile Performance**: Build upon existing responsive design patterns in current components
8. **Error Boundaries**: Utilize existing error handling patterns and UI components
9. **Component Architecture**: Follow existing component structure and naming conventions in the codebase
10. **API Patterns**: Match existing API route patterns used in `/api/business-profiles/` and other endpoints

## Scoring

**Confidence Level: 9/10**

This PRP provides comprehensive context, clear implementation paths, and addresses all major technical requirements for the influencer outreach feature. The detailed schema, types, component structure, and validation steps should enable successful one-pass implementation. Slight uncertainty (1 point deducted) comes from potential edge cases in notification delivery and real-time status sync that may require iteration during implementation.
