-- Create payment_settings table for storing Paystack keys
CREATE TABLE IF NOT EXISTS public.payment_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  paystack_public_key TEXT,
  paystack_secret_key TEXT
);

-- Only one row should exist (the admin's current settings)
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;

-- Allow admins to read and update payment settings
CREATE POLICY "Admins read payment settings" ON public.payment_settings
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update payment settings" ON public.payment_settings
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins insert payment settings" ON public.payment_settings
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.payment_settings TO authenticated;
GRANT ALL ON public.payment_settings TO service_role;

-- Insert default empty row
INSERT INTO public.payment_settings (paystack_public_key, paystack_secret_key)
  VALUES (NULL, NULL)
  ON CONFLICT DO NOTHING;
