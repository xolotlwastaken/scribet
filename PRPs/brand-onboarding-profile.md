
name: "Brand Onboarding & Profile Management PRP"
description: |
  Comprehensive Project Requirements Plan for implementing multi-profile onboarding and management for brands/products/services in the InfluencerFinder web app.

## Purpose

Enable brands to create, manage, and switch between multiple business profiles, each with its own influencer matching, CRM, and outreach history, using a modern, mobile-responsive Next.js interface.

## Core Principles
1. **Context is King**: Leverage and reference all relevant code, schema, and documentation
2. **Validation Loops**: Provide executable tests and validation gates for all flows
3. **Information Dense**: Use clear, actionable checklists and codebase patterns
4. **Progressive Success**: Start with onboarding, then dashboard, then integration

---

## Goal

Create a production-ready multi-profile onboarding and management system for brands, with:
- Seamless onboarding and profile creation
- Fast profile switching and editing
- Profile-scoped influencer search and CRM
- Secure, RLS-enforced data isolation
- Clean, mobile-responsive UI

## Why

- **Business value**: Enables brands to manage multiple products/services, increasing platform utility and retention
- **User impact**: Simplifies onboarding, switching, and management of brand profiles
- **Integration**: Powers influencer matching and CRM per profile
- **Security**: Ensures strict user/profile data isolation

## What

A Next.js onboarding and dashboard system with:
- Multi-profile onboarding and management for brands
- Profile creation, editing, switching, archiving, and deletion
- Profile-scoped influencer search and CRM integration
- Optimistic UI updates, toasts, and loading states
- Secure Supabase RLS for all profile and CRM data

### Success Criteria

- [ ] Users can create and manage multiple business profiles
- [ ] Onboarding flow redirects new users to profile creation
- [ ] Dashboard lists all profiles and allows fast switching
- [ ] Each profile powers its own influencer matching and CRM
- [ ] All data is isolated by user and profile via RLS
- [ ] Mobile-responsive, clean UI with clear feedback
- [ ] All TypeScript types/interfaces are defined
- [ ] All validation gates and tests pass

## All Needed Context

### Documentation & References
```yaml
# MUST READ - Include these in your context window
- file: influencer-finder/src/app/onboarding/brand/page.tsx
  why: Onboarding flow and profile creation logic
- file: influencer-finder/src/app/dashboard/brand/page.tsx
  why: Brand dashboard, profile listing, and switching
- file: influencer-finder/src/components/brand/BusinessProfileForm.tsx
  why: Profile creation/editing form UI and validation
- file: influencer-finder/src/components/brand/BusinessProfileCard.tsx
  why: Profile display and details UI
- file: influencer-finder/src/components/brand/BusinessProfileSelector.tsx
  why: Profile switching UI logic
- file: influencer-finder/src/components/brand/BusinessProfileList.tsx
  why: Profile list rendering and dashboard integration
- file: influencer-finder/src/types/
  why: TypeScript types/interfaces for business profiles and matches
- file: influencer-finder/src/lib/supabase/client.ts
  why: Supabase client and query patterns
- file: influencer-finder/src/lib/supabase/crm-queries.ts
  why: CRM data integration and profile scoping
- url: https://supabase.com/docs/guides/auth/row-level-security
  why: RLS policies for user/profile data isolation
- url: https://nextjs.org/docs/app/building-your-application/data-fetching/forms-and-mutations
  why: Server actions for form handling and data mutations
- docfile: initial-prompts/brand-onboarding-profile-prp.md
  why: Original requirements and technical specifications
```

---

## Implementation Blueprint

### 1. Data Models & Types
  - Mirror the `business_profiles` schema in Supabase
  - Define TypeScript types/interfaces for business profiles and influencer matches in `src/types/`

### 2. Onboarding Flow
  - After registration, check if the user has any business profiles
  - If not, redirect to `/onboarding/brand`
  - Render `BusinessProfileForm.tsx` for profile creation
  - On submit, save to Supabase and redirect to `/dashboard/brand`

### 3. Multi-Profile Dashboard
  - `/dashboard/brand` lists all profiles using `BusinessProfileList.tsx`
  - Each profile is displayed with `BusinessProfileCard.tsx`
  - `BusinessProfileSelector.tsx` allows switching between profiles
  - "+ Add New Business Profile" links to onboarding form

### 4. Brand/Product Dashboard
  - Clicking a profile brings user to `/dashboard/brand/[id]` (dynamic route)
  - Show profile details, allow editing via `BusinessProfileForm.tsx`
  - Integrate influencer search and CRM (already implemented)

### 5. Integration Points
  - Use selected profile data for influencer search, CRM, and outreach
  - Store and retrieve embeddings for matching
  - Scope all influencer and outreach data to the selected profile

### 6. Error Handling & UX
  - Show success toasts on update, error feedback on failure
  - Use loading skeletons or spinners for async operations
  - Optimistic UI updates for profile changes

### 7. Security
  - Apply RLS policies as specified in the INPUT file
  - Ensure all Supabase queries are scoped to the authenticated user

---

## Ordered Actionable Tasks

1. **Types & Schema**
   - Define TypeScript types for business profiles and matches
   - Ensure Supabase schema is migrated and RLS is enabled

2. **Onboarding**
   - Implement onboarding redirect logic post-registration
   - Build onboarding form (`BusinessProfileForm.tsx`) with validation

3. **Dashboard**
   - List all profiles (`BusinessProfileList.tsx`)
   - Implement profile switching (`BusinessProfileSelector.tsx`)
   - Add "+ Add New Business Profile" button

4. **Profile Management**
   - Implement profile editing, renaming, archiving, duplicating, deleting
   - Show profile details (`BusinessProfileCard.tsx`)

5. **Integration**
   - Pass selected profile data to influencer search and CRM modules
   - Ensure all queries and mutations are profile-scoped

6. **UX & Feedback**
   - Add toasts, error handling, and loading states

7. **Testing & Validation**
   - Write unit and integration tests for onboarding, dashboard, and profile management

---

## Validation Gates

```bash
npm run lint
npm run type-check
npm run build
npm test
```

---

## Quality Checklist

- [x] Includes all relevant context and documentation from INPUT file
- [x] References existing code and patterns where applicable
- [x] Defines a clear and achievable implementation path
- [x] Covers error handling and UX loading states
- [x] Specifies TypeScript types/interfaces
- [x] Contains validation commands for CI/testing

---

## Confidence Score

**9/10** — All requirements are clear and actionable. Minor clarifications may be needed for edge cases or future enhancements.

---
