## Influencer Recommendation Engine – Initial Prompt

### Overview

This feature enables brands and businesses to discover and connect with the most relevant influencers for their specific products or services. By leveraging vector embeddings and semantic search, the system matches each business profile to influencers whose content, audience, and expertise align with the brand’s goals and target market. The recommendation engine is designed to be fast, accurate, and seamlessly integrated into the brand dashboard experience.

---

### Core Functionality

- For a selected business profile, recommend a ranked list of influencers most likely to be a good fit for marketing that product/service.
- Use the business profile’s details (name, description, niche, target audience, campaign goal, etc.) to generate a semantic embedding.
- Compare this embedding to the `profile_embedding` column in the `influencers` table using vector similarity search.
- Display recommended influencers in the dashboard, with match scores and rationale.
- Allow users to refine search with additional filters (e.g., niche, audience size, platform).

---

### Embedding Generation Timing

Embeddings for business profiles should be generated or updated whenever the user first saves or updates their brand/product information. This ensures that influencer recommendations are fast and always use the most current profile data. Embeddings should not be generated at search time.

---

### Data Flow

1. User selects a business profile in the dashboard.
2. System generates or retrieves a vector embedding for the selected business profile (using Gemini or OpenAI).
3. Perform a vector similarity search in Supabase against the `influencers.profile_embedding` column.
4. Return a ranked list of influencers, including match score and key profile info.
5. Display results in the UI, allowing users to view details, start outreach, or add to CRM.

---

### Key Requirements

- Embedding generation for business profiles (on create/update).
- Efficient vector search in Supabase (using pgvector).
- All influencer recommendations are scoped to the selected business profile.
- Clear UI for displaying recommendations, match scores, and influencer details.
- Support for future enhancements (e.g., feedback loop, multi-profile support, advanced filters).

---

### Example User Flow

1. Brand creates or selects a business profile.
2. Navigates to the “Influencers” tab in the dashboard.
3. System automatically recommends top influencers for that profile.
4. User can view influencer details, initiate outreach, or save to CRM.

---

### Integration Points

- Business profile creation/editing (embedding generation).
- Influencer search and recommendation (vector similarity).
- CRM and outreach modules (actions on recommended influencers).

---

### Future Enhancements

- Feedback loop to improve recommendations based on user actions.
- Support for multi-modal embeddings (text, image, etc.).
- Advanced filtering and analytics.
