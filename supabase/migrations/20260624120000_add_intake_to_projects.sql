-- Add intake JSON column to projects to persist signup/intake data
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS intake JSONB DEFAULT '{}'::jsonb;

GRANT SELECT, INSERT, UPDATE ON public.projects(intake) TO authenticated;
GRANT ALL ON public.projects(intake) TO service_role;

-- Ensure row-level security still applies (projects RLS already exists)

-- Update the trigger to set updated_at is not necessary; intake writes will update updated_at via existing trigger
