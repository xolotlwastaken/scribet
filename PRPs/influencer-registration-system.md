# Project Requirements Plan: Influencer Registration Feature

## Purpose

Implement a comprehensive influencer registration system that transforms the existing brand-focused influencer finder webapp into a two-sided marketplace where influencers can register, verify their social media accounts, and manage incoming collaboration requests.

## Core Principles

1. **Context is King**: Leverage existing architecture patterns from the current Next.js/Supabase stack
2. **Validation Loops**: Provide executable tests for social media verification and user role management
3. **Information Dense**: Integrate seamlessly with existing scraper data and vector search
4. **Progressive Success**: Build registration first, then verification, then CRM integration

---

## Goal

Create a production-ready influencer registration system where:

- Influencers can self-register and verify social media accounts (X/Twitter and Reddit)
- Self-registered profiles integrate with existing scraped influencer data
- Role-based authentication distinguishes between brands and influencers
- Influencers can manage incoming collaboration requests in their own CRM dashboard
- Brands can send direct collaboration requests to verified influencers

## Why

- **Business value**: Transform single-sided app into marketplace, increasing user base and engagement
- **Market opportunity**: Enable influencers to actively participate rather than being passively scraped
- **Data quality**: Self-submitted data provides richer, more accurate influencer profiles
- **User experience**: Direct communication channel between brands and influencers

## What

A Next.js registration and dashboard system with:

- Multi-step influencer onboarding with social media verification
- Role-based authentication (brand vs influencer user types)
- Integration layer merging scraped and self-registered data
- Influencer-specific CRM for managing incoming requests
- Enhanced brand experience with direct request functionality

### Success Criteria

- [ ] Influencers can register and choose user type during signup
- [ ] Social media verification works for X/Twitter and Reddit accounts
- [ ] Self-registered influencers appear in brand search results alongside scraped data
- [ ] Role-based authentication redirects users to appropriate dashboards
- [ ] Influencers can manage their profile, availability, and pricing
- [ ] Brands can send collaboration requests directly to registered influencers
- [ ] Request tracking works bidirectionally (brand CRM + influencer CRM)
- [ ] Data integrity maintained between scraped and verified profiles
- [ ] Mobile-responsive experience for both user types

## All Needed Context

### Documentation & References

```yaml
# MUST READ - Include these in your context window
- file: src/app/dashboard/page.tsx
  why: Existing brand dashboard patterns and auth handling

- file: src/types/influencer.ts
  why: Current data models and database schema patterns

- file: src/lib/supabase/client.ts
  why: Database client setup and authentication patterns

- file: supabase/migrations/20250126_crm_tables.sql
  why: Existing CRM table structure and RLS policies

- url: https://supabase.com/docs/guides/auth/auth-helpers/nextjs
  why: Multi-role authentication and user metadata management

- url: https://supabase.com/docs/guides/auth/row-level-security
  why: RLS policies for multi-tenant, role-based data access

- url: https://docs.x.com/en/docs/twitter-api/users/lookup/api-reference/get-users-by-username-username
  why: X/Twitter profile verification API patterns

- url: https://praw.readthedocs.io/en/stable/getting_started/quick_start.html
  why: Reddit profile verification via PRAW

- url: https://ai.google.dev/gemini-api/docs
  why: Profile enhancement and bio generation patterns

- repo: c:\Users\xolot\Desktop\saas-3\x-scraper-backend\scripts\setup_database.sql
  why: Existing influencer table schema and vector search functions

- docfile: influencer-registration-feature.md
  why: Original feature requirements and technical specifications
```

### Current Codebase Structure

```bash
src/
├── app/
│   ├── dashboard/page.tsx                 # Brand dashboard (existing)
│   ├── auth/                              # Authentication pages
│   └── api/                               # API routes and server actions
├── components/
│   ├── ui/                                # shadcn/ui components
│   ├── layout/                            # Header, navigation
│   └── search/                            # Influencer search (existing)
├── types/
│   ├── influencer.ts                      # Existing influencer types
│   └── database.ts                        # Database type definitions
├── lib/
│   ├── supabase/                          # Database client and queries
│   └── utils.ts                           # Utility functions
└── hooks/                                 # React hooks for data fetching
```

### Desired Codebase Structure (additions)

```bash
src/
├── app/
│   ├── auth/
│   │   ├── register/
│   │   │   ├── page.tsx                   # Registration with user type selection
│   │   │   └── verify/page.tsx            # Social media verification
│   │   └── complete-profile/page.tsx      # Post-verification profile completion
│   ├── dashboard/
│   │   ├── influencer/                    # New influencer dashboard
│   │   │   ├── page.tsx                   # Main influencer dashboard
│   │   │   ├── profile/page.tsx           # Profile management
│   │   │   ├── requests/page.tsx          # Incoming collaboration requests
│   │   │   └── settings/page.tsx          # Availability and preferences
│   │   └── brand/page.tsx                 # Renamed from dashboard/page.tsx
│   └── api/
│       ├── auth/
│       │   └── complete-registration/route.ts  # Complete registration flow
│       ├── verification/
│       │   ├── twitter/route.ts           # X/Twitter verification
│       │   └── reddit/route.ts            # Reddit verification
│       └── influencer/
│           ├── profile/route.ts           # Profile CRUD operations
│           └── requests/route.ts          # Collaboration request management
├── components/
│   ├── auth/
│   │   ├── UserTypeSelector.tsx           # Choose brand vs influencer
│   │   ├── SocialVerification.tsx         # Social media verification
│   │   └── ProfileCompletion.tsx          # Complete influencer profile
│   ├── influencer/
│   │   ├── ProfileEditor.tsx              # Edit influencer profile
│   │   ├── RequestsManager.tsx            # Manage incoming requests
│   │   ├── AvailabilitySettings.tsx       # Set availability and rates
│   │   └── VerificationBadge.tsx          # Display verification status
│   └── shared/
│       ├── CollaborationRequest.tsx       # Request form component
│       └── UserRoleGuard.tsx              # Role-based route protection
├── types/
│   ├── user.ts                            # User role and metadata types
│   ├── verification.ts                    # Social media verification types
│   └── collaboration.ts                   # Collaboration request types
├── lib/
│   ├── supabase/
│   │   ├── influencer-queries.ts          # Influencer-specific queries
│   │   ├── verification-service.ts        # Social media verification
│   │   └── collaboration-queries.ts       # Request management queries
│   ├── verification/
│   │   ├── twitter-api.ts                 # X/Twitter API integration
│   │   └── reddit-api.ts                  # Reddit API integration
│   └── utils/
│       ├── profile-merge.ts               # Merge scraped + verified data
│       └── role-helpers.ts                # User role utility functions
└── hooks/
    ├── useUserRole.ts                     # User role management
    ├── useInfluencerProfile.ts            # Influencer profile state
    └── useCollaborationRequests.ts        # Request management
```

### Known Gotchas & Library Quirks

```typescript
// CRITICAL: Supabase Auth metadata for user roles
// User metadata must be set during registration for role-based access
// Example: { user_type: 'influencer' | 'brand', verified_accounts: [] }

// GOTCHA: X/Twitter API rate limits for profile verification
// 300 requests per 15-minute window for user lookup
// Must implement proper rate limiting and caching

// PATTERN: Existing app uses RLS with auth.uid() for user isolation
// All new tables must follow same RLS pattern for security

// INTEGRATION: Scraped vs verified data merge strategy
// Prioritize verified data over scraped, but preserve engagement metrics
// Use username matching to link profiles

// VERIFICATION: Reddit API requires OAuth app registration
// PRAW client needs proper credentials and user consent flow

// PERFORMANCE: Vector search must include both scraped and verified profiles
// Update search functions to query unified view
```

## Implementation Blueprint

### Data Models and Structure

Create enhanced data models for multi-role system:

```typescript
// Add to types/user.ts
export type UserRole = "brand" | "influencer";

export interface UserMetadata {
  user_type: UserRole;
  verified_accounts: VerifiedAccount[];
  registration_completed: boolean;
  influencer_profile_id?: string;
}

export interface VerifiedAccount {
  platform: "twitter" | "reddit";
  username: string;
  profile_url: string;
  verified_at: string;
  verification_data: any;
}

// Add to types/influencer.ts
export interface InfluencerProfile {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  bio: string;
  is_verified: boolean;
  verified_accounts: VerifiedAccount[];
  niche: string[];
  interests: string[];
  availability_status: "available" | "busy" | "unavailable";
  min_collaboration_rate?: number;
  preferred_collaboration_types: string[];
  location?: string;
  profile_image_url?: string;
  source: "scraped" | "verified" | "merged";
  scraped_data_id?: string; // Link to original scraped profile
  created_at: string;
  updated_at: string;
}

// Add to types/collaboration.ts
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
```

### Database Schema Extensions

```sql
-- Add user role tracking to auth.users metadata
-- This is handled through Supabase Auth metadata, no table needed

-- Create verified influencer profiles table
CREATE TABLE verified_influencer_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    username VARCHAR(255) UNIQUE NOT NULL,
    display_name VARCHAR(255),
    bio TEXT,
    bio_embedding VECTOR(768),
    niche TEXT[] DEFAULT '{}',
    interests TEXT[] DEFAULT '{}',
    availability_status VARCHAR(20) DEFAULT 'available'
        CHECK (availability_status IN ('available', 'busy', 'unavailable')),
    min_collaboration_rate INTEGER,
    preferred_collaboration_types TEXT[] DEFAULT '{}',
    location VARCHAR(255),
    profile_image_url TEXT,
    verified_accounts JSONB DEFAULT '[]',
    is_verified BOOLEAN DEFAULT FALSE,
    source VARCHAR(20) DEFAULT 'verified'
        CHECK (source IN ('scraped', 'verified', 'merged')),
    scraped_data_id UUID REFERENCES influencers(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create collaboration requests table
CREATE TABLE collaboration_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    to_influencer_id UUID NOT NULL REFERENCES verified_influencer_profiles(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    collaboration_type VARCHAR(100),
    proposed_rate INTEGER,
    status VARCHAR(20) DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'declined', 'negotiating')),
    response_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create unified influencer view (scraped + verified)
CREATE OR REPLACE VIEW unified_influencers AS
SELECT
    id,
    username,
    display_name,
    bio,
    bio_embedding,
    follower_count,
    following_count,
    tweet_count,
    verified,
    location,
    profile_image_url,
    topics,
    'scraped' as source,
    NULL as user_id,
    NULL as availability_status,
    created_at,
    updated_at
FROM influencers
UNION ALL
SELECT
    id,
    username,
    display_name,
    bio,
    bio_embedding,
    NULL as follower_count,
    NULL as following_count,
    NULL as tweet_count,
    is_verified as verified,
    location,
    profile_image_url,
    niche as topics,
    source,
    user_id,
    availability_status,
    created_at,
    updated_at
FROM verified_influencer_profiles;

-- Indexes and RLS policies
CREATE INDEX idx_verified_profiles_user_id ON verified_influencer_profiles(user_id);
CREATE INDEX idx_verified_profiles_username ON verified_influencer_profiles(username);
CREATE INDEX idx_collaboration_requests_to_user ON collaboration_requests(to_influencer_id);
CREATE INDEX idx_collaboration_requests_from_user ON collaboration_requests(from_user_id);

-- RLS Policies
ALTER TABLE verified_influencer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_requests ENABLE ROW LEVEL SECURITY;

-- Users can manage their own influencer profile
CREATE POLICY "Users can manage own influencer profile"
    ON verified_influencer_profiles
    FOR ALL USING (auth.uid() = user_id);

-- Public read access to verified profiles (for search)
CREATE POLICY "Public read access to verified profiles"
    ON verified_influencer_profiles
    FOR SELECT USING (true);

-- Users can send and receive collaboration requests
CREATE POLICY "Users can send collaboration requests"
    ON collaboration_requests
    FOR INSERT WITH CHECK (auth.uid() = from_user_id);

CREATE POLICY "Users can view their sent requests"
    ON collaboration_requests
    FOR SELECT USING (auth.uid() = from_user_id);

CREATE POLICY "Influencers can view incoming requests"
    ON collaboration_requests
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM verified_influencer_profiles
            WHERE id = to_influencer_id AND user_id = auth.uid()
        )
    );

CREATE POLICY "Influencers can update request status"
    ON collaboration_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM verified_influencer_profiles
            WHERE id = to_influencer_id AND user_id = auth.uid()
        )
    );
```

### Ordered Implementation Tasks

```yaml
Phase 1: User Registration & Role Management (Days 1-2)

Task 1.1: Enhanced Authentication Flow
MODIFY src/app/auth/register/page.tsx:
  - ADD UserTypeSelector component for brand vs influencer choice
  - INTEGRATE with Supabase auth metadata setting
  - PRESERVE existing registration patterns

CREATE src/components/auth/UserTypeSelector.tsx:
  - MIRROR design patterns from existing auth components
  - ADD role selection with clear explanations
  - VALIDATE user type before proceeding

Task 1.2: Role-based Routing
CREATE src/lib/utils/role-helpers.ts:
  - ADD getUserRole() function reading auth metadata
  - ADD role-based redirect logic
  - INCLUDE TypeScript type guards

CREATE src/components/shared/UserRoleGuard.tsx:
  - PROTECT routes based on user role
  - REDIRECT to appropriate dashboard
  - HANDLE loading and error states

Task 1.3: Dashboard Restructuring
MOVE src/app/dashboard/page.tsx TO src/app/dashboard/brand/page.tsx:
  - PRESERVE all existing functionality
  - UPDATE navigation references
  - MAINTAIN auth patterns

CREATE src/app/dashboard/influencer/page.tsx:
  - MIRROR structure from brand dashboard
  - FOCUS on incoming requests and profile management
  - USE consistent UI patterns

Phase 2: Social Media Verification (Days 3-4)

Task 2.1: X/Twitter Verification
CREATE src/lib/verification/twitter-api.ts:
  - IMPLEMENT Twitter API v2 user lookup
  - ADD rate limiting and error handling
  - CACHE verification results

CREATE src/app/api/verification/twitter/route.ts:
  - VALIDATE username format
  - CALL Twitter API for profile verification
  - STORE verification data in user metadata

Task 2.2: Reddit Verification
CREATE src/lib/verification/reddit-api.ts:
  - IMPLEMENT PRAW-based profile verification
  - ADD OAuth flow for account linking
  - HANDLE Reddit API rate limits

CREATE src/app/api/verification/reddit/route.ts:
  - VALIDATE Reddit username format
  - VERIFY account existence and activity
  - STORE verification data securely

Task 2.3: Verification UI Components
CREATE src/components/auth/SocialVerification.tsx:
  - ADD platform selection (Twitter/Reddit)
  - IMPLEMENT real-time verification status
  - SHOW verification progress and errors

CREATE src/app/auth/verify/page.tsx:
  - ORCHESTRATE verification flow
  - HANDLE multiple platform verification
  - REDIRECT to profile completion

Phase 3: Profile Management System (Days 5-6)

Task 3.1: Influencer Profile CRUD
CREATE src/lib/supabase/influencer-queries.ts:
  - ADD createInfluencerProfile function
  - ADD updateInfluencerProfile function
  - ADD getInfluencerProfile with verification status
  - INCLUDE profile merging logic

CREATE src/app/api/influencer/profile/route.ts:
  - IMPLEMENT CRUD operations
  - ADD bio embedding generation
  - HANDLE profile image uploads

Task 3.2: Profile Completion Flow
CREATE src/components/auth/ProfileCompletion.tsx:
  - ADD multi-step form for profile details
  - INCLUDE niche/interest selection
  - ADD availability and rate settings

CREATE src/app/auth/complete-profile/page.tsx:
  - ORCHESTRATE profile completion
  - VALIDATE required fields
  - REDIRECT to influencer dashboard

Task 3.3: Profile Management Interface
CREATE src/components/influencer/ProfileEditor.tsx:
  - IMPLEMENT profile editing form
  - ADD real-time validation
  - INCLUDE verification badge display

CREATE src/app/dashboard/influencer/profile/page.tsx:
  - DISPLAY current profile
  - ALLOW editing with optimistic updates
  - SHOW verification status

Phase 4: Data Integration Layer (Days 7-8)

Task 4.1: Profile Merging Logic
CREATE src/lib/utils/profile-merge.ts:
  - IMPLEMENT scraped + verified data merge
  - PRIORITIZE verified data fields
  - PRESERVE engagement metrics from scraped data
  - HANDLE username matching conflicts

Task 4.2: Enhanced Search Integration
MODIFY src/lib/supabase/search-queries.ts:
  - UPDATE vector search to query unified_influencers view
  - ADD source filtering (scraped vs verified)
  - INCLUDE availability status in results

MODIFY src/components/search/InfluencerCard.tsx:
  - ADD verification badges
  - SHOW availability status
  - ADD "Send Request" button for verified influencers

Task 4.3: Migration and Data Sync
CREATE scripts/migrate-scraped-data.ts:
  - LINK existing scraped profiles to verified accounts
  - MERGE duplicate profiles based on username
  - PRESERVE data integrity

Phase 5: Collaboration Request System (Days 9-10)

Task 5.1: Request Management Backend
CREATE src/lib/supabase/collaboration-queries.ts:
  - ADD sendCollaborationRequest function
  - ADD getIncomingRequests function
  - ADD updateRequestStatus function
  - INCLUDE notification triggers

CREATE src/app/api/collaboration/requests/route.ts:
  - IMPLEMENT request CRUD operations
  - ADD input validation and rate limiting
  - HANDLE status updates

Task 5.2: Brand-side Request Interface
CREATE src/components/shared/CollaborationRequest.tsx:
  - ADD request form with message and rate
  - INCLUDE collaboration type selection
  - VALIDATE required fields

MODIFY src/components/search/InfluencerCard.tsx:
  - ADD "Send Request" button
  - INTEGRATE with CollaborationRequest component
  - HANDLE request success/error states

Task 5.3: Influencer Request Management
CREATE src/components/influencer/RequestsManager.tsx:
  - DISPLAY incoming requests
  - ADD accept/decline/negotiate actions
  - SHOW request history and status

CREATE src/app/dashboard/influencer/requests/page.tsx:
  - LIST all incoming requests
  - FILTER by status and date
  - INCLUDE bulk actions

Phase 6: Testing & Optimization (Days 11-12)

Task 6.1: Integration Testing
- TEST end-to-end registration flow
- VERIFY social media verification works
- VALIDATE role-based access control
- CHECK data merge accuracy

Task 6.2: Performance Optimization
- OPTIMIZE vector search queries
- IMPLEMENT proper caching strategies
- ADD pagination for large datasets
- MONITOR API rate limits

Task 6.3: Security Audit
- REVIEW RLS policies
- TEST cross-user data access prevention
- VALIDATE input sanitization
- CHECK authentication edge cases
```

### Integration Points

```yaml
DATABASE:
  - migration: "20250127_influencer_registration.sql"
  - indexes: "Vector search, user lookup, request management"
  - rls: "Role-based policies for verified profiles and requests"

AUTHENTICATION:
  - modify: "Supabase Auth metadata for user roles"
  - add: "Social media verification workflows"
  - pattern: "Role-based routing and dashboard selection"

SEARCH:
  - extend: "Vector search to include verified influencers"
  - modify: "unified_influencers view for search results"
  - add: "Availability filtering and verification badges"

API_INTEGRATIONS:
  - add: "Twitter API v2 for profile verification"
  - add: "Reddit API via PRAW for account verification"
  - pattern: "Rate limiting and caching for external APIs"

UI_COMPONENTS:
  - extend: "Existing auth flows with role selection"
  - add: "Verification components and status indicators"
  - modify: "Search results to show verification and availability"
```

## Validation Loop

### Level 1: Syntax & Style

```bash
# Run these FIRST - fix any errors before proceeding
npm run lint                               # Check ESLint rules
npm run type-check                         # TypeScript compilation
npx prettier --check "src/**/*.{ts,tsx}"   # Code formatting

# Expected: No errors. If errors, READ the error and fix.
```

### Level 2: Database & Migration Tests

```bash
# Validate database setup
supabase db reset                          # Reset to test migrations
supabase db push                           # Apply new migration
supabase gen types typescript --local > src/types/supabase.ts # Generate types

# Test RLS policies - should fail cross-user access
psql -h localhost -p 5432 -U postgres -d postgres -c "
  SET auth.uid = 'user1-id';
  SELECT * FROM verified_influencer_profiles WHERE user_id = 'user2-id';
"
# Expected: Empty result (RLS blocking cross-user access)

# Test unified view
psql -h localhost -p 5432 -U postgres -d postgres -c "
  SELECT source, count(*) FROM unified_influencers GROUP BY source;
"
# Expected: Counts for 'scraped' and 'verified' sources
```

### Level 3: Authentication & Role Tests

```bash
# Test registration flow
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "influencer@test.com", "password": "test123", "user_type": "influencer"}'

# Test role-based routing
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/user/role
# Expected: {"role": "influencer", "registration_completed": false}

# Test social verification
curl -X POST http://localhost:3000/api/verification/twitter \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser"}'
# Expected: {"verified": true, "profile_data": {...}}
```

### Level 4: Integration Tests

```bash
# Start the development server
npm run dev

# Test complete influencer registration flow
npx playwright test tests/influencer-registration.spec.ts

# Test brand-to-influencer request flow
npx playwright test tests/collaboration-requests.spec.ts

# Test profile merging with existing scraped data
npx playwright test tests/profile-merging.spec.ts

# Expected: All tests pass with proper data flow
```

### Level 5: Performance & Security Tests

```bash
# Test vector search performance with unified data
npm run test:performance

# Security scan for RLS policy compliance
npm run test:security

# Load testing for verification APIs
npm run test:load

# Expected: Performance within acceptable bounds, no security issues
```

## Final Validation Checklist

- [ ] Database migration runs successfully: `supabase db push`
- [ ] All TypeScript compiles: `npm run type-check`
- [ ] No linting errors: `npm run lint`
- [ ] All tests pass: `npm test`
- [ ] RLS policies prevent cross-user data access
- [ ] Role-based authentication works correctly
- [ ] Social media verification functions for Twitter and Reddit
- [ ] Influencer registration flow completes successfully
- [ ] Brand users can send collaboration requests
- [ ] Influencer users can manage incoming requests
- [ ] Profile merging preserves data integrity
- [ ] Vector search includes both scraped and verified profiles
- [ ] Mobile responsive design works for all new components
- [ ] Performance is acceptable with expected data volumes
- [ ] Security audit passes for user role isolation

## Error Patterns & Troubleshooting

### Common Issues:

1. **Social Verification Failures**: Check API credentials and rate limits
2. **Role Routing Errors**: Verify auth metadata is set correctly during registration
3. **Profile Merge Conflicts**: Ensure username matching logic handles edge cases
4. **RLS Policy Violations**: Check auth.uid() context in all queries
5. **Vector Search Performance**: Verify indexes on unified_influencers view

### Debug Commands:

```bash
# Check auth metadata
SELECT raw_user_meta_data FROM auth.users WHERE email = 'test@example.com';

# Verify profile merge results
SELECT * FROM unified_influencers WHERE username = 'testuser';

# Check collaboration request flow
SELECT * FROM collaboration_requests WHERE from_user_id = 'user-id';

# Monitor API rate limits
npm run dev -- --inspect-brk
```

## Quality Gates

- **Code Quality**: ESLint/Prettier compliance, TypeScript strict mode
- **Performance**: Vector search under 500ms, API responses under 200ms
- **Security**: Proper RLS implementation, input validation, rate limiting
- **UX**: Consistent with existing app design, intuitive role-based flows
- **Integration**: Seamless with existing search, auth, and CRM systems
- **Data Integrity**: Accurate profile merging, no data loss in migrations

---

## Anti-Patterns to Avoid

- ❌ Don't bypass RLS policies for convenience - maintain security
- ❌ Don't store sensitive verification data in client-side state
- ❌ Don't ignore API rate limits - implement proper throttling
- ❌ Don't create duplicate user records - use proper role metadata
- ❌ Don't break existing brand functionality during integration
- ❌ Don't hardcode platform-specific logic - make verification extensible

## Confidence Assessment: 9/10

**High Confidence Factors:**

- ✅ Clear reference from existing CRM implementation
- ✅ Well-defined database schema with RLS patterns
- ✅ Proven authentication patterns in current app
- ✅ Established vector search and embedding pipeline
- ✅ Comprehensive validation and testing strategy

**Risk Mitigation:**

- Phased implementation with validation gates
- Social media API integration follows official documentation
- Profile merging logic with comprehensive test cases
- Role-based security with thorough access control testing

This PRP provides a clear, actionable roadmap for implementing a production-ready influencer registration system that seamlessly integrates with the existing Next.js/Supabase architecture while maintaining security, performance, and user experience standards.
