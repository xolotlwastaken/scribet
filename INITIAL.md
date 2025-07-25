## FEATURE:

- A modern, responsive web app that helps micro-SaaS founders discover and reach out to relevant influencers.
- Users enter a short product description or niche. The app:
  - Uses Gemini to extract semantic concepts from the input.
  - Converts this to a vector embedding and performs a similarity search in Supabase vector store (pre-populated by the scraper).
  - Displays a ranked list of influencers with rationale for each match.
  - Allows drafting/editing of outreach messages with Gemini.
  - Tracks outreach status in a simple built-in CRM.

- Built with **Next.js (React)**, **Supabase**, and **Google Gemini**.
- No direct interaction or dependency on the scraper service — only reads from the shared Supabase DB.

## EXAMPLES:


### Codebase Inspirations:
- [nextjs14-supabase-dashboard](https://github.com/w3labkr/nextjs14-supabase-dashboard) – Clean Next.js + Supabase architecture.
- [nextbase-nextjs-supabase-starter](https://github.com/imbhargav5/nextbase-nextjs-supabase-starter?tab=readme-ov-file) - Nextbase Lite is a simple Next.js 13 + Supabase boilerplate. It includes a Next.js 13 app with Typescript, Supabase and Tailwind CSS. It includes the all new app folder, layout components, React server components and more!
- [next-saas-starter](https://github.com/async-labs/saas) – Great state and auth patterns.
- Supabase Vector Search Example: [docs link](https://supabase.com/docs/guides/ai/vector)

## DOCUMENTATION:

- [Next.js](https://nextjs.org/docs)
- [Supabase](https://supabase.com/docs)
- [Supabase Vector Store](https://supabase.com/docs/guides/ai/vector)
- [Google Gemini](https://ai.google.dev)

## OTHER CONSIDERATIONS:

- Use `@supabase/auth-helpers-nextjs` for secure auth integration.
- Add `.env.example` with:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `GEMINI_API_KEY`
- UI should use Tailwind CSS and feel modern, fast, and mobile-friendly.
- All influencer data comes from Supabase only. No scraping logic or heavy lifting happens in the frontend.
- Outreach messages are generated with Gemini based on the influencer’s bio + product niche.
- Supabase RLS should restrict access to CRM data per user.
