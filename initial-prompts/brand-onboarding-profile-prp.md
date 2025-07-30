## Brand Onboarding & Profile Management Feature


### Overview

This feature introduces a clean, structured way for brands and businesses using the InfluencerFinder web app to onboard, manage, and update their brand profile(s). Now, users can create and manage multiple business profiles under a single account. Each business profile powers its own influencer matching engine, CRM, and outreach history, enabling agencies and solo founders to manage multiple products or services independently. The interface must be mobile-responsive, intuitive, and integrated seamlessly into the existing app design.

---

### Core Brand Profile Functionality


#### 1. Business Profile Management (Multi-Profile Support)

Enable authenticated users (brands) to:

- Create and store multiple business profiles, each with essential product/service information
- View, edit, rename, archive, or duplicate business profiles from the dashboard
- Switch between business profiles using a selector (dropdown or sidebar)
- Use stored business profile data to drive influencer discovery, recommendations, and outreach logic


**Captured Business Profile Fields:**

| Field               | Description                                                      |
|---------------------|------------------------------------------------------------------|
| `name`              | Name of the product, brand, or business                         |
| `description`       | Short overview of the product or service                        |
| `niche`             | Niche or category                                               |
| `target_audience`   | Description of ideal customer or target demographic             |
| `campaign_goal`     | Main goal for the campaign (e.g., signups, demos, awareness)    |
| `website`           | Company or product website URL                                  |
| `industry`          | Industry category                                               |
| `social_links`      | Array of social URLs (Twitter, LinkedIn, Instagram, etc.)       |
| `logo_url`          | Link to uploaded brand logo (optional)                          |
| `contact_email`     | Contact point for influencers or platform support               |
| `embedding`         | Vector embedding for profile (used for influencer matching)     |
| `created_at`        | Timestamp                                                       |

---


### Database Schema

Create the following `business_profiles` table in Supabase (replaces or extends `brand_profiles`):

```sql
-- Business profiles table for Supabase (multi-profile support)
CREATE TABLE business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    niche VARCHAR(100),
    target_audience TEXT,
    campaign_goal TEXT,
    website VARCHAR(255),
    industry VARCHAR(100),
    social_links TEXT[],
    logo_url VARCHAR(255),
    contact_email VARCHAR(255),
    embedding VECTOR(1536), -- or the size used for Gemini
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Influencer matches table (per business profile)
CREATE TABLE influencer_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_profile_id UUID REFERENCES business_profiles(id) ON DELETE CASCADE,
    influencer_id UUID REFERENCES influencers(id) ON DELETE CASCADE,
    match_score FLOAT,
    match_rationale TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Frontend Implementation


#### Folder Structure
```bash
influencer-finder/src/app/dashboard/brand/
├── page.tsx                      # Main business profile dashboard (view/edit/switch)

influencer-finder/src/components/brand/
├── BusinessProfileForm.tsx        # Onboarding/editing form for business profiles
├── BusinessProfileCard.tsx        # Display view of selected business profile
├── BusinessProfileSelector.tsx    # Dropdown or sidebar for switching profiles
└── BusinessProfileList.tsx        # List of all business profiles (manage/archive)
```

#### Components


**BusinessProfileForm.tsx**
- Tailwind-styled form for creating/editing business profiles
- Uses useForm() from React Hook Form
- Pre-fills existing values if profile exists
- Validates required fields (e.g., name, contact_email)
- Allows saving changes via Server Actions

**BusinessProfileCard.tsx**
- Displays all business profile data in a structured layout
- Uses icons or tags for social links
- Show a placeholder if no logo uploaded

**BusinessProfileSelector.tsx**
- Dropdown or sidebar for switching between business profiles
- Option to "+ Add New Business Profile"

**BusinessProfileList.tsx**
- List all business profiles for the user
- Options to rename, archive, duplicate, or delete profiles


#### Integration Points
- Use selected business profile data to semantically enhance input passed to Gemini during influencer search
- Embed each business profile's vector into Supabase vector store to improve matching
- Autofill Gemini outreach prompts using business profile info
- All influencer matches, outreach history, and CRM data are scoped to the selected business profile

### UX & UI Requirements

- Form and profile view should be responsive and fast
- Clear visual states:
  - ✅ Success toast on update
  - ⚠️ Error feedback on failure
- Brand logo is optional, placeholder used if none uploaded
- Minimalist, clean form layout similar to Linear/Notion


### Key User Flows


#### Onboarding (First-Time User)
1. After signup, check if user has any business profiles in Supabase.
2. If not, redirect to `/onboarding/brand` (`influencer-finder/src/app/onboarding/brand/page.tsx`) to complete the onboarding form for their first brand/product/service.
3. On submit, save the data in Supabase and redirect to `/dashboard/brand` (`influencer-finder/src/app/dashboard/brand/page.tsx`), which shows all of the user's brands/products/services (should only have one at this point).

#### Multi-Profile Dashboard
1. `/dashboard/brand` (`influencer-finder/src/app/dashboard/brand/page.tsx`) displays a list of all business profiles for the user.
2. Each profile is shown using `BusinessProfileCard` (`influencer-finder/src/components/brand/BusinessProfileCard.tsx`).
3. The user can switch between profiles using `BusinessProfileSelector` (`influencer-finder/src/components/brand/BusinessProfileSelector.tsx`).
4. Option to "+ Add New Business Profile" at the top, which links to the onboarding form.
5. `BusinessProfileList` (`influencer-finder/src/components/brand/BusinessProfileList.tsx`) allows managing (rename, archive, duplicate, delete) profiles.

#### Brand/Product Dashboard
1. Clicking a profile in `/dashboard/brand` brings the user to a dashboard specific to that brand/product (e.g., `/dashboard/brand/[id]`).
2. Here, the user can:
   - Edit brand/product information (`BusinessProfileForm.tsx`)
   - Search for recommended influencers (already implemented)
   - Handle CRM and outreach to influencers (already implemented)

#### Influencer Discovery & Matching
1. On influencer discovery route, fetch selected business profile data
2. Use profile to enhance embedding and search queries
3. All influencer matches, outreach, and CRM data are scoped to the selected business profile

#### Outreach & CRM
1. User can select influencers, auto-generate outreach messages, edit/save drafts, and track status per business profile

#### Profile Management
1. Users can rename, archive, or duplicate business profiles
2. View separate outreach history and influencer matches per profile
3. Export data (influencers, messages) per business


### Supabase RLS Policy (Security)

Apply the following Row-Level Security (RLS) to business_profiles and influencer_matches:

```sql
-- Enable RLS
ALTER TABLE business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE influencer_matches ENABLE ROW LEVEL SECURITY;

-- Only allow users to access their own business profiles
CREATE POLICY "Users can access their own business profiles"
  ON business_profiles
  FOR ALL
  USING (auth.uid() = user_id);

-- Only allow users to access influencer matches for their business profiles
CREATE POLICY "Users can access their own influencer matches"
  ON influencer_matches
  FOR ALL
  USING (business_profile_id IN (SELECT id FROM business_profiles WHERE user_id = auth.uid()));
```


### Optimizations & Considerations

- Optimistic UI updates (pending mutation success)
- Debounced form submissions
- Efficient switching and loading of business profiles
- All influencer data, matches, and outreach history are scoped to the selected business profile
- Future: allow multiple users per business (team accounts)
- Use Supabase storage bucket for logo uploads (future enhancement)


### Future Enhancements

- Image upload for brand logos via Supabase storage
- Business analytics (e.g., # of matches, outreach performance)
- Support for multiple users per business (team accounts)
- Invite teammates to co-manage a business profile
- Archive, duplicate, or export business profiles


### Summary

| Feature | Status |
|-------------------------------------|--------|
| Business profile creation (multi)    | ✅     |
| Edit/update profile                  | ✅     |
| View saved profile                   | ✅     |
| Switch between business profiles     | ✅     |
| Use profile in influencer search     | ✅     |
| RLS secured per user                 | ✅     |
| Logo upload                         | 🚧 Future |
| Multi-user teams                    | 🚧 Future |
| Archive/duplicate/export profiles    | 🚧 Future |