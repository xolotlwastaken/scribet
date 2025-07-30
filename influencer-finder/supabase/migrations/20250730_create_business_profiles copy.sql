-- Migration: Add business_profile_id to user_outreach for per-brand CRM
ALTER TABLE public.user_outreach
  ADD COLUMN IF NOT EXISTS business_profile_id uuid REFERENCES public.business_profiles(id) ON DELETE CASCADE;
-- Migration: Create business_profiles table for multi-profile onboarding
CREATE TABLE IF NOT EXISTS public.business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  company_description text,
  industry text NOT NULL,
  website text,
  target_audience text NOT NULL,
  collaboration_budget text,
  preferred_niches text[] DEFAULT '{}',
  archived boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Row Level Security: Only allow users to access their own profiles
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own business profiles" ON public.business_profiles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own business profiles" ON public.business_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own business profiles" ON public.business_profiles
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own business profiles" ON public.business_profiles
  FOR DELETE USING (auth.uid() = user_id);
