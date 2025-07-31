# Context

I have just added the ability for users to create different business profiles (for inidivudal products and services). (see PRPs\brand-onboarding-profile.md). I now want them to be able to search for influencers to market their product/service (influencer-finder\src\app\dashboard\brand\[id]\page.tsx).

I have a supabase table called influencers which stores information about each influencer (including a column called profile_embedding which contains embeddings about that influecner).

I also have a business_profiles table which stores information about the brand/product specified by the user. (but this table has no embedding column).

I want to be able to recommend the most suitable infleucners for a brand/product.

# Task

Create an initial prompt to feed into [prp-prompts\generate-prp.md] for this feature. Ensure that the format and depth of content is consistent with the other files in [initial-prompts]
