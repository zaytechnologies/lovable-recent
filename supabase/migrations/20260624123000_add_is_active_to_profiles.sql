-- Add active/inactive status to client profiles for admin directory management
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

GRANT SELECT, INSERT, UPDATE ON public.profiles(is_active) TO authenticated;
GRANT ALL ON public.profiles(is_active) TO service_role;

CREATE POLICY "Admins update all profiles" ON public.profiles
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
