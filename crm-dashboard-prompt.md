# CRM Dashboard Feature Prompt

## FEATURE:

Build a simple, clean CRM dashboard for the InfluencerFinder web app that allows micro-SaaS founders to track their influencer outreach status. The focus is on providing an intuitive interface to manage and monitor outreach efforts without overwhelming complexity.

## Core CRM Functionality:

### **Outreach Status Tracking**

- Track outreach status for each influencer (Not Contacted, Reached Out, Responded, Negotiating, Agreed, Declined)
- Add personal notes for each influencer relationship
- View outreach history and timeline
- Simple status updates with visual indicators

## TECHNICAL SPECIFICATIONS:

### Database Schema Requirements:

```sql
-- Simple CRM table to add to existing Supabase schema

-- Influencer relationships table
CREATE TABLE influencer_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    influencer_id UUID REFERENCES influencers(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'not_contacted', -- not_contacted, reached_out, responded, negotiating, agreed, declined
    notes TEXT,
    contact_email VARCHAR(255),
    last_contact_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, influencer_id)
);
```

### Frontend Requirements:

#### **CRM Dashboard Pages Structure:**

```
/dashboard/crm/
├── page.tsx                 # Main CRM dashboard with influencer list
└── [id]/
    └── page.tsx            # Individual influencer relationship details
```

#### **Key Components to Build:**

- `CRMDashboard` - Main dashboard with influencer list and status overview
- `InfluencerStatusCard` - Individual influencer card with status and quick actions
- `StatusUpdateDialog` - Simple modal for updating outreach status and notes
- `OutreachTimeline` - Basic timeline view of outreach history

#### **Integration Points:**

- Add "Add to CRM" button on influencer search results
- Track existing relationships when viewing search results
- Simple status indicators throughout the app

### UI/UX Requirements:

#### Simple, Clean Design:

- **Grid/List view** of influencers with status badges
- **Status filtering** (All, Not Contacted, Reached Out, etc.)
- **Quick status updates** with dropdown or button clicks
- **Clean typography** and visual hierarchy
- **Mobile-responsive design** following existing app design system

#### Key User Flows:

1. **Discover → Add to CRM**: From search results, add influencers to track
2. **Update Status**: Quick status updates as outreach progresses
3. **View Notes**: Add and view personal notes about each influencer

## EXAMPLES:

### Codebase Inspirations:

- [nextjs14-supabase-dashboard](https://github.com/w3labkr/nextjs14-supabase-dashboard) – Clean Next.js + Supabase architecture
- [nextbase-nextjs-supabase-starter](https://github.com/imbhargav5/nextbase-nextjs-supabase-starter?tab=readme-ov-file) - Nextbase Lite is a simple Next.js 13 + Supabase boilerplate. It includes a Next.js 13 app with Typescript, Supabase and Tailwind CSS. It includes the all new app folder, layout components, React server components and more!

### UI Inspirations:

- [Linear](https://linear.app/) – Clean issue tracking interface
- [Notion Database](https://www.notion.so/) – Simple table view with status updates
- [GitHub Issues](https://github.com/features/issues) – Status badges and filtering

## DOCUMENTATION:

- [Supabase RLS](https://supabase.com/docs/guides/auth/row-level-security) – User data isolation
- [Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/forms-and-mutations) – Form handling
- [Tailwind CSS](https://tailwindcss.com/docs) – Styling and responsive design

## OTHER CONSIDERATIONS:

### Security & Privacy:

- Implement RLS policies for user-specific CRM data
- Secure contact information storage

### Performance:

- Efficient loading of influencer relationships
- Optimistic updates for status changes

### Future Enhancements:

- Email integration for direct outreach
- Basic analytics (response rates)
- Export functionality

This simplified CRM should provide essential outreach tracking without overwhelming complexity, focusing on a clean, intuitive interface that helps micro-SaaS founders stay organized with their influencer relationships.
