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
-- Outreach tracking table
CREATE TABLE outreach_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_profile_id UUID REFERENCES business_profiles(id) ON DELETE CASCADE,
    influencer_id UUID REFERENCES influencers(id) ON DELETE CASCADE,
    message TEXT,
    status VARCHAR(50) DEFAULT 'sent' CHECK (status IN ('sent', 'accepted', 'rejected', 'negotiating')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(business_profile_id, influencer_id)
);

-- RLS policies
ALTER TABLE outreach_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Business can access their own outreach" ON outreach_records
    FOR ALL USING (auth.uid() = business_profile_id);
CREATE POLICY "Influencer can access outreach sent to them" ON outreach_records
    FOR SELECT USING (auth.uid() = influencer_id);

-- Indexes
CREATE INDEX idx_outreach_business_id ON outreach_records(business_profile_id);
CREATE INDEX idx_outreach_influencer_id ON outreach_records(influencer_id);
CREATE INDEX idx_outreach_status ON outreach_records(status);
CREATE INDEX idx_outreach_updated ON outreach_records(updated_at DESC);
```

### TypeScript Type Definitions

#### `src/types/database.ts`

```typescript
export interface OutreachRecord {
  id: string;
  business_profile_id: string;
  influencer_id: string;
  message: string;
  status: "sent" | "accepted" | "rejected" | "negotiating";
  created_at: string;
  updated_at: string;
}
```

#### `src/types/crm.ts`

```typescript
export type OutreachRecord =
  Database["public"]["Tables"]["outreach_records"]["Row"];
export type OutreachInsert =
  Database["public"]["Tables"]["outreach_records"]["Insert"];
export type OutreachUpdate =
  Database["public"]["Tables"]["outreach_records"]["Update"];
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

├── app/
│   ├── dashboard/
│   │   ├── crm/
│   │   │   ├── page.tsx            # CRM dashboard with outreach history
│   │   │   └── [id]/page.tsx       # Individual outreach record details
│   ├── api/
│   │   ├── outreach/
│   │   │   ├── route.ts            # Outreach creation and status update
│   │   │   └── [id]/route.ts       # Individual outreach record operations
├── components/
│   ├── brand/
│   │   └── OutreachForm.tsx        # Form for sending outreach messages
│   ├── influencer/
│   │   └── OutreachNotification.tsx # Notification and response UI
│   ├── crm/
│   │   ├── OutreachTracker.tsx     # Outreach status/history display
│   │   └── StatusBadge.tsx         # Status indicator
├── types/
│   ├── database.ts
│   ├── crm.ts
│   └── influencer.ts
```

### 2. Data Flow Architecture

1. **Outreach Flow**:
   ```
   Business selects influencer(s) → OutreachForm → API → outreach_records table → CRM dashboard
   ```
2. **Notification Flow**:
   ```
   Outreach record created/updated → Notification sent to influencer → Influencer responds → Status updated → Business notified
   ```
3. **CRM Sync**:
   ```
   Outreach status changes → CRM dashboard updates for both business and influencer
   ```

### 3. Core Implementation Components

#### `src/components/brand/OutreachForm.tsx`

```typescript
// ...existing code...
// Form for composing and sending outreach messages
```

#### `src/components/influencer/OutreachNotification.tsx`

```typescript
// ...existing code...
// UI for influencer to view and respond to outreach
```

#### `src/app/api/outreach/route.ts`

```typescript
// ...existing code...
// API route for creating outreach records and updating status
```

#### `src/components/crm/OutreachTracker.tsx`

```typescript
// ...existing code...
// Displays outreach history and status for business/influencer
```

### 4. Error Handling, Validation, Loading States

- Validate outreach message input (length, content)
- Handle API errors and display user-friendly messages
- Show loading indicators for API calls and status updates
- Ensure real-time updates (Supabase subscriptions or polling)
- Implement optimistic UI updates for status changes

### 5. Ordered Actionable Tasks

1. Design and implement OutreachForm for business users
2. Build API route for outreach record creation and status updates
3. Integrate outreach history/status into CRM dashboard
4. Implement notification system for influencers
5. Build influencer response UI and API
6. Synchronize status updates across dashboards
7. Add error handling and loading states
8. Test end-to-end flow for both business and influencer users

## Validation Gates (Executable Steps)

### Development Commands

```bash
npm run lint
npm run type-check
npm run build
npm test
```

- Manual test: Send outreach, verify notifications, accept/reject, check CRM updates

### Database Setup Commands

```bash
npx supabase db push
npx supabase gen types typescript --project-id YOUR_PROJECT_REF > src/types/database.ts
```

### Quality Validation Steps

1. **Type Safety**: `npm run type-check` passes without errors
2. **Linting**: `npm run lint` passes without warnings
3. **Build**: `npm run build` completes successfully
4. **Outreach Flow**: Outreach creation, notification, and response work for both parties
5. **CRM Sync**: Status updates reflected in both dashboards
6. **Responsive**: UI works on mobile and desktop
7. **Performance**: Page load times under 3 seconds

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

1. **RLS Policies**: Test that only authorized users can access/update outreach records
2. **Status Sync**: Ensure status changes are reflected in both dashboards in real time
3. **Notification Delivery**: Handle notification failures gracefully
4. **TypeScript**: Regenerate types after any schema changes
5. **Environment Variables**: All required env vars must be set for app to function
6. **Mobile Performance**: Test outreach and notification flows on slower connections
7. **Error Boundaries**: Implement React error boundaries for graceful failure handling

## Scoring

**Confidence Level: 9/10**

This PRP provides comprehensive context, clear implementation paths, and addresses all major technical requirements for the influencer outreach feature. The detailed schema, types, component structure, and validation steps should enable successful one-pass implementation. Slight uncertainty (1 point deducted) comes from potential edge cases in notification delivery and real-time status sync that may require iteration during implementation.
