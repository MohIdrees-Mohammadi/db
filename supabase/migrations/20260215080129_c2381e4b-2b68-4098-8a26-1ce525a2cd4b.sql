
-- Add contact and billing fields to organizations
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS contact_email text,
  ADD COLUMN IF NOT EXISTS contact_phone text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS billing_info jsonb NOT NULL DEFAULT '{}'::jsonb;
