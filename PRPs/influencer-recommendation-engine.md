# Influencer Recommendation Engine – PRP

## Overview

This feature enables brands and businesses to discover and connect with the most relevant influencers for their specific products or services. By leveraging vector embeddings and semantic search, the system matches each business profile to influencers whose content, audience, and expertise align with the brand’s goals and target market. The recommendation engine is designed to be fast, accurate, and seamlessly integrated into the brand dashboard experience.

---

## Database Schema

Ensure the following schema is present in Supabase:

```sql
-- Add embedding column to business_profiles (if not present)
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS embedding VECTOR(768);

-- Influencers table must have profile_embedding
-- (Assume already present)

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
```

---

## Frontend Implementation

**Folder Structure**

```
influencer-finder/src/app/dashboard/brand/[id]/page.tsx      # Brand dashboard (tab: Influencers)
influencer-finder/src/components/search/SearchForm.tsx        # Influencer search filters
influencer-finder/src/components/search/SearchResults.tsx     # Display influencer recommendations
```

**Key Components**

- `SearchForm`: Accepts filters (niche, audience size, platform)
- `SearchResults`: Displays recommended influencers, match scores, rationale

---

## Integration Points

- On business profile create/update, generate embedding using Gemini/OpenAI API and store in `business_profiles.embedding`
- On "Influencers" tab load, fetch recommendations using vector similarity search against `influencers.profile_embedding`
- All recommendations are scoped to the selected business profile
- Support additional filters in search

---

## User Flows

### 1. Embedding Generation

1. User creates or updates a business profile
2. System generates embedding and saves to `business_profiles.embedding`

### 2. Influencer Recommendation

1. User selects a business profile and navigates to the "Influencers" tab
2. System fetches the profile's embedding
3. Performs vector similarity search in Supabase against `influencers.profile_embedding`
4. Returns ranked list of influencers with match scores
5. User can view details, start outreach, or add to CRM

---

## Optimizations & Considerations

- Embeddings for business profiles are generated/updated on save (not at search time)
- Efficient vector search using pgvector
- Clear error handling and loading states in UI
- TypeScript types for all API responses and UI components
- Future: feedback loop, multi-modal embeddings, advanced analytics

---

## Validation Gates

```bash
npm run lint
npm run type-check
npm run build
npm test
```

---

## Summary Table

| Feature                               | Status    |
| ------------------------------------- | --------- |
| Business profile embedding generation | ✅        |
| Influencer vector similarity search   | ✅        |
| Recommendations scoped to profile     | ✅        |
| UI for recommendations & match scores | ✅        |
| Error/loading state handling          | ✅        |
| Advanced filters                      | 🚧 Future |
| Feedback/analytics                    | 🚧 Future |

---

## Confidence

**Confidence in one-pass successful implementation:** 9/10

All requirements and integration points are clear. Follows established codebase patterns. Relies on well-documented APIs and libraries. Edge cases and error handling are addressed.

---

**End of PRP**
