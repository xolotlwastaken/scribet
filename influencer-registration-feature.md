# Influencer Registration Feature - Generate PRP

## Feature Request

Implement an influencer registration system where influencers can:

- Register as an influencer on the platform
- Provide a link to their social media account (X/Twitter and Reddit)
- Submit additional information (niche, interests, availability, etc.)
- Track incoming collaboration requests in a CRM dashboard
- Manage their influencer profile and settings

## Context

This feature extends the existing influencer finder webapp to become a two-sided marketplace where:

1. **Brands/SaaS founders** can search for and reach out to influencers (existing functionality)
2. **Influencers** can register, get discovered, and manage incoming requests (new functionality)

## Current System Architecture

- **Frontend**: Next.js 15 app with Supabase auth, TypeScript, Tailwind CSS
- **Backend**: Supabase database with existing `influencers` table (populated by scrapers)
- **AI**: Google Gemini for content generation and semantic search
- **Auth**: Supabase Auth with Row Level Security (RLS)

## Key Technical Requirements

### Database Changes

- Extend existing `influencers` table or create related tables for:
  - User-submitted influencer profiles
  - Self-registration data vs scraped data differentiation
  - Availability status and preferences
  - Incoming collaboration requests tracking

### New User Flows

1. **Influencer Registration**:

   - Social media verification (X/Reddit profile linking)
   - Profile completion (niche, bio, interests, rates, availability)
   - Profile review/approval process

2. **Influencer Dashboard**:

   - Profile management
   - Incoming request notifications
   - Request response/tracking system
   - Analytics/metrics view

3. **Enhanced Brand Flow**:
   - Ability to send collaboration requests to registered influencers
   - Request status tracking
   - Response management

### Integration Points

- **Scrapers**: Differentiate between scraped data and self-registered data
- **Vector Search**: Include self-registered influencers in search results
- **CRM**: Extend existing CRM for both sides of marketplace
- **Auth**: Role-based access (brands vs influencers)

## Desired User Experience

### For Influencers

```
1. Land on platform → See influencer registration CTA
2. Sign up → Choose "I'm an Influencer" user type
3. Connect social accounts → Verify X/Reddit profiles
4. Complete profile → Add niche, bio, rates, availability
5. Dashboard → Manage incoming requests, update profile
6. Notifications → Get alerted to new collaboration opportunities
```

### For Brands (Enhanced)

```
1. Find influencer via search (existing)
2. View enhanced profile (now includes self-submitted data)
3. Send collaboration request → Direct to influencer's dashboard
4. Track request status → Pending/Accepted/Declined
5. Manage conversations → Built-in messaging/notes
```

## Success Metrics

- Influencers can successfully register and verify social accounts
- Self-registered influencers appear in search results alongside scraped data
- Brands can send and track collaboration requests
- Influencers can manage incoming requests efficiently
- Clear separation between scraped and verified influencer data
- Mobile-responsive experience for both user types

## Technical Considerations

- **Data Integrity**: Merge/deduplicate scraped vs self-registered influencers
- **Verification**: Validate social media account ownership
- **Performance**: Efficient queries across expanded dataset
- **Security**: Proper RLS policies for multi-sided platform
- **Scalability**: Design for growing influencer and brand user bases

## Implementation Priority

1. **Phase 1**: Basic influencer registration and profile management
2. **Phase 2**: Social media verification and data integration
3. **Phase 3**: Collaboration request system and CRM enhancement
4. **Phase 4**: Advanced features (messaging, analytics, ratings)

Please generate a comprehensive PRP following the established template that covers:

- Detailed database schema changes
- Complete user flows and UI components
- Integration with existing scraper data
- Security and performance considerations
- Step-by-step implementation tasks
- Comprehensive testing strategy
