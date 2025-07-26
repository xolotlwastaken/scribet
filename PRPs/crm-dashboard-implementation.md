name: "CRM Dashboard Implementation PRP"
description: |
Comprehensive Project Requirements Plan for implementing a simple, clean CRM dashboard for influencer outreach tracking in the InfluencerFinder web app.

## Goal

Build a modern, intuitive CRM dashboard that allows micro-SaaS founders to track their influencer outreach status with a clean, Linear/Notion-inspired interface. The system should seamlessly integrate with the existing influencer search functionality and provide essential outreach management without overwhelming complexity.

## Why

- **Business Value**: Enables users to move from discovery to relationship management, increasing platform stickiness and conversion to paid plans
- **User Impact**: Provides organized outreach tracking, reducing manual work and improving follow-up consistency
- **Integration**: Natural extension of existing influencer search, creating a complete discovery-to-conversion workflow
- **Problems Solved**: Eliminates spreadsheet-based outreach tracking, reduces lost opportunities, improves outreach organization

## What

A CRM dashboard with influencer relationship tracking, status management, note-taking, and outreach timeline visualization that follows the existing app's slate gray/electric blue design system.

### Success Criteria

- [ ] Users can add influencers from search results to CRM tracking
- [ ] Simple status updates (Not Contacted → Reached Out → Responded → etc.)
- [ ] Personal notes and contact information storage per influencer
- [ ] Clean, responsive dashboard with filtering and list/grid views
- [ ] Secure user data isolation with Supabase RLS
- [ ] Mobile-responsive design following existing app patterns
- [ ] Integration with existing auth and database systems

## All Needed Context

### Documentation & References

```yaml
# MUST READ - Include these in your context window
- file: src/app/dashboard/page.tsx
  why: Existing dashboard patterns, auth handling, and layout structure

- file: src/types/influencer.ts
  why: Existing type definitions and database schema patterns

- file: src/lib/supabase/client.ts
  why: Database client setup and TypeScript integration

- file: src/components/ui/button.tsx
  why: Existing UI component patterns and variants using class-variance-authority

- file: src/app/globals.css
  why: Current color system with slate gray/electric blue theme variables

- url: https://supabase.com/docs/guides/auth/row-level-security
  why: RLS policies for user data isolation in CRM tables

- url: https://nextjs.org/docs/app/building-your-application/data-fetching/forms-and-mutations
  why: Server actions for form handling and data mutations

- docfile: crm-dashboard-prompt.md
  why: Original simplified requirements and technical specifications
```

### Current Codebase Structure

```bash
src/
├── app/
│   ├── dashboard/
│   │   └── page.tsx                    # Existing dashboard with auth and search
│   ├── auth/                           # Authentication pages with dark theme
│   ├── api/                           # API routes and server actions
│   └── globals.css                    # Slate gray/blue theme system
├── components/
│   ├── ui/                            # shadcn/ui components (button, etc.)
│   ├── layout/                        # Header, navigation components
│   └── search/                        # Existing influencer search components
├── types/
│   ├── influencer.ts                  # Existing types including OutreachRecord
│   └── database.ts                    # Database type definitions
├── lib/
│   ├── supabase/                      # Database client setup
│   ├── utils.ts                       # Utility functions
│   └── validations.ts                 # Form validation schemas
└── hooks/
    └── useInfluencerSearch.ts         # Existing search hook patterns
```

### Desired Codebase Structure (additions)

```bash
src/
├── app/
│   └── dashboard/
│       └── crm/
│           ├── page.tsx               # Main CRM dashboard
│           └── [id]/
│               └── page.tsx           # Individual influencer relationship page
├── components/
│   └── crm/
│       ├── CRMDashboard.tsx          # Main dashboard component
│       ├── InfluencerStatusCard.tsx  # Individual influencer card
│       ├── StatusUpdateDialog.tsx    # Status update modal
│       ├── OutreachTimeline.tsx      # Timeline component
│       └── AddToCRMButton.tsx        # Add to CRM button for search results
├── hooks/
│   ├── useCRMData.ts                 # CRM data fetching and mutations
│   └── useStatusUpdate.ts            # Status update optimistic updates
└── lib/
    └── supabase/
        └── crm-queries.ts            # CRM-specific database queries
```

### Known Gotchas & Library Quirks

```typescript
// CRITICAL: Supabase RLS requires user authentication for all CRM operations
// Example: All queries must include user_id filter for security

// GOTCHA: Next.js App Router requires 'use client' for interactive components
// Example: StatusUpdateDialog needs client-side state management

// PATTERN: Existing app uses server actions for mutations
// Example: Follow existing auth patterns in dashboard/page.tsx

// DESIGN: Current theme uses CSS custom properties for colors
// Example: Use existing --primary-blue and --secondary-gray variables

// TYPESCRIPT: Existing types use Database['public']['Tables'] pattern
// Example: Follow type patterns from types/influencer.ts
```

## Implementation Blueprint

### Data Models and Structure

Create CRM data models following existing patterns:

```typescript
// Add to types/database.ts - following existing pattern
export interface CRMRelationship {
  id: string;
  user_id: string;
  influencer_id: string;
  status:
    | "not_contacted"
    | "reached_out"
    | "responded"
    | "negotiating"
    | "agreed"
    | "declined";
  notes: string | null;
  contact_email: string | null;
  last_contact_date: string | null;
  created_at: string;
  updated_at: string;
}

// Extend existing OutreachRecord type for compatibility
export interface ExtendedOutreachRecord extends OutreachRecord {
  relationship?: CRMRelationship;
}

// Form schemas for validation
export const crmUpdateSchema = z.object({
  status: z.enum([
    "not_contacted",
    "reached_out",
    "responded",
    "negotiating",
    "agreed",
    "declined",
  ]),
  notes: z.string().max(1000).optional(),
  contact_email: z.string().email().optional(),
});
```

### Task Implementation Order

```yaml
Task 1: Database Setup
MODIFY supabase/migrations/:
  - CREATE migration: 20250127_crm_relationships.sql
  - ADD table: influencer_relationships with RLS policies
  - ENSURE user_id foreign key constraints
  - ADD indexes for performance

Task 2: Core Types and Queries
CREATE src/lib/supabase/crm-queries.ts:
  - MIRROR pattern from: existing database client usage
  - ADD functions: getCRMRelationships, updateRelationshipStatus, addToCRM
  - INCLUDE proper TypeScript types and error handling

Task 3: CRM Hook Implementation
CREATE src/hooks/useCRMData.ts:
  - FOLLOW pattern from: useInfluencerSearch.ts
  - ADD SWR/React Query for data fetching
  - INCLUDE optimistic updates for status changes

Task 4: Main CRM Dashboard Page
CREATE src/app/dashboard/crm/page.tsx:
  - MIRROR structure from: dashboard/page.tsx
  - PRESERVE existing auth checking patterns
  - ADD CRM-specific layout and filtering

Task 5: Core CRM Components
CREATE src/components/crm/ directory:
  - CRMDashboard.tsx: Main dashboard with list/grid toggle
  - InfluencerStatusCard.tsx: Individual cards with status badges
  - StatusUpdateDialog.tsx: Modal for status/notes updates
  - FOLLOW existing component patterns from components/ui/

Task 6: Individual Relationship Page
CREATE src/app/dashboard/crm/[id]/page.tsx:
  - PATTERN: Follow dynamic route structure
  - ADD detailed view with timeline and notes
  - INCLUDE navigation back to main dashboard

Task 7: Integration with Search
MODIFY existing search components:
  - ADD AddToCRMButton to search results
  - UPDATE search state to show existing relationships
  - PRESERVE existing search functionality

Task 8: Status Management Components
CREATE additional CRM components:
  - OutreachTimeline.tsx: Timeline visualization
  - StatusBadge.tsx: Reusable status indicators
  - CRMFilters.tsx: Status filtering controls
```

### Per Task Pseudocode

```typescript
// Task 1: Database Migration
-- Migration: 20250127_crm_relationships.sql
CREATE TABLE influencer_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    influencer_id UUID REFERENCES influencers(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'not_contacted',
    notes TEXT,
    contact_email VARCHAR(255),
    last_contact_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, influencer_id)
);

-- RLS Policies
ALTER TABLE influencer_relationships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can only access their own relationships"
    ON influencer_relationships FOR ALL
    USING (auth.uid() = user_id);

// Task 3: CRM Hook Pattern
export function useCRMData() {
  // PATTERN: Follow existing hook structure
  const { data: relationships, mutate } = useSWR('/api/crm/relationships', fetcher)

  const updateStatus = async (id: string, status: string, notes?: string) => {
    // CRITICAL: Optimistic updates for better UX
    const optimisticData = relationships?.map(rel =>
      rel.id === id ? { ...rel, status, notes } : rel
    )
    mutate(optimisticData, false)

    // PATTERN: Server action call
    await updateRelationshipStatus(id, status, notes)
    mutate() // Revalidate
  }

  return { relationships, updateStatus, isLoading: !relationships }
}

// Task 4: Main Dashboard Structure
export default async function CRMPage() {
  // PATTERN: Follow existing auth pattern from dashboard/page.tsx
  const supabase = createServerComponentClient<Database>({ cookies })
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  return (
    <div className="min-h-screen bg-secondary-gray">
      <CRMDashboard userId={user.id} />
    </div>
  )
}

// Task 5: Status Card Component
export function InfluencerStatusCard({ relationship, onStatusUpdate }) {
  // PATTERN: Use existing button variants and design system
  const statusColors = {
    not_contacted: 'bg-gray-100 text-gray-800',
    reached_out: 'bg-blue-100 text-blue-800',
    responded: 'bg-green-100 text-green-800',
    // ... other statuses
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
      {/* DESIGN: Follow existing card patterns */}
      <Badge className={statusColors[relationship.status]}>
        {relationship.status.replace('_', ' ')}
      </Badge>
      {/* ... rest of card content */}
    </div>
  )
}
```

### Integration Points

```yaml
DATABASE:
  - migration: "20250127_crm_relationships.sql"
  - indexes: "CREATE INDEX idx_user_relationships ON influencer_relationships(user_id)"
  - rls: "Enable RLS with user_id policies"

ROUTING:
  - add: "src/app/dashboard/crm/page.tsx"
  - add: "src/app/dashboard/crm/[id]/page.tsx"
  - pattern: "Follow existing dashboard route structure"

COMPONENTS:
  - extend: "src/components/search/ with AddToCRM buttons"
  - create: "src/components/crm/ directory with all CRM components"
  - pattern: "Use existing ui/ components for consistency"

NAVIGATION:
  - modify: "src/components/layout/Header.tsx"
  - add: "CRM nav link in dashboard navigation"
  - pattern: "Follow existing navigation structure"
```

## Validation Loop

### Level 1: Syntax & Style

```bash
# Run these FIRST - fix any errors before proceeding
npm run lint                             # Check ESLint rules
npm run type-check                       # TypeScript compilation
npx prettier --check "src/**/*.{ts,tsx}" # Code formatting

# Expected: No errors. If errors, READ the error and fix.
```

### Level 2: Database & Migration Tests

```bash
# Validate database setup
supabase db reset                        # Reset to test migrations
supabase db push                         # Apply new migration
supabase gen types typescript --local > src/types/supabase.ts # Generate types

# Test RLS policies
psql -h localhost -p 5432 -U postgres -d postgres -c "
  SELECT * FROM influencer_relationships WHERE user_id = 'test-user-id';
"
# Expected: Empty result or proper user isolation
```

### Level 3: Component Unit Tests

```typescript
// CREATE __tests__/crm/ directory with test files:

// test/components/crm/InfluencerStatusCard.test.tsx
describe("InfluencerStatusCard", () => {
  it("displays correct status badge", () => {
    const relationship = { status: "reached_out" /* ... */ };
    render(<InfluencerStatusCard relationship={relationship} />);
    expect(screen.getByText("reached out")).toBeInTheDocument();
  });

  it("handles status updates", async () => {
    const onUpdate = jest.fn();
    render(
      <InfluencerStatusCard
        relationship={mockRelationship}
        onStatusUpdate={onUpdate}
      />
    );
    // Test status update interaction
  });
});

// test/hooks/useCRMData.test.ts
describe("useCRMData", () => {
  it("fetches relationships correctly", async () => {
    // Test hook data fetching
  });

  it("optimistically updates status", async () => {
    // Test optimistic updates
  });
});
```

```bash
# Run and iterate until passing:
npm run test                             # Run all tests
npm run test -- --coverage              # Check test coverage
# If failing: Read error, understand root cause, fix code, re-run
```

### Level 4: Integration Test

```bash
# Start the development server
npm run dev

# Test key user flows
# 1. Navigate to /dashboard/crm
curl -b cookies.txt http://localhost:3000/dashboard/crm
# Expected: CRM dashboard loads with auth check

# 2. Test adding influencer to CRM
# (Manual test in browser - add influencer from search results)

# 3. Test status updates
# (Manual test - update status and verify persistence)

# If errors: Check browser console and Next.js logs for issues
```

### Level 5: End-to-End User Flow Test

```bash
# Complete user journey validation
# 1. Login to app
# 2. Search for influencers
# 3. Add influencer to CRM
# 4. Navigate to CRM dashboard
# 5. Update status and add notes
# 6. View individual relationship page
# 7. Verify data persistence across sessions

# Expected: Seamless flow with proper data persistence and UI feedback
```

## Final Validation Checklist

- [ ] Database migration runs successfully: `supabase db push`
- [ ] All TypeScript compiles: `npm run type-check`
- [ ] No linting errors: `npm run lint`
- [ ] All tests pass: `npm run test`
- [ ] RLS policies prevent cross-user data access
- [ ] CRM dashboard loads with proper authentication
- [ ] Can add influencers from search results to CRM
- [ ] Status updates work with optimistic UI
- [ ] Notes and contact info persist correctly
- [ ] Individual relationship pages load correctly
- [ ] Mobile responsive design works properly
- [ ] Integration with existing search doesn't break functionality
- [ ] UI follows existing slate gray/electric blue design system
- [ ] Performance is acceptable with reasonable data loads

## Error Patterns & Troubleshooting

### Common Issues:

1. **RLS Policy Errors**: Check auth.uid() in policies, ensure user context
2. **Type Errors**: Verify Database types match migration schema
3. **Hydration Errors**: Ensure server/client component boundaries are correct
4. **Status Update Failures**: Check optimistic update patterns and revalidation
5. **Navigation Issues**: Verify route structure matches file organization

### Debug Commands:

```bash
# Check database state
supabase logs --level debug

# Verify types generation
supabase gen types typescript --local

# Check build output
npm run build

# Monitor real-time changes
npm run dev -- --turbo
```

## Quality Gates

- **Code Quality**: ESLint/Prettier compliance, TypeScript strict mode
- **Performance**: Fast status updates, efficient data loading
- **Security**: Proper RLS implementation, input validation
- **UX**: Consistent with existing app design, mobile responsive
- **Integration**: Seamless with existing search and auth systems
