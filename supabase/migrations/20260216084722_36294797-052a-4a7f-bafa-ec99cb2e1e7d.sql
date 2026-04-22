
-- Add hosting/domain management and invoice header fields to organizations
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS hosting_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS hosting_expires_at timestamp with time zone DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS domain_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS domain_expires_at timestamp with time zone DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS invoice_header jsonb NOT NULL DEFAULT '{}'::jsonb;

-- invoice_header schema: { company_name, company_name_en, slogan, logo_url, phones: [], email, address }
