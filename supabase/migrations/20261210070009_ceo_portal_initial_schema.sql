-- Shared Supabase licensing schema for two separate applications:
--   1) CEO Portal web app manages clients, plans, and license keys.
--   2) Zakhira desktop app redeems/checks a license for a business.
-- This is additive. It keeps the existing Zakhira tenant tables intact.
-- Requires the existing public.businesses table from the Zakhira schema.

BEGIN;

-- CEO Portal admins are Supabase Auth users with a separate platform-level role.
-- Do not add CEO admins to business_members: that table is for tenant users.
CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- CEO Portal client/customer records. business_id stays NULL until a client
-- redeems a key from the Zakhira app and is linked to its business profile.
CREATE TABLE IF NOT EXISTS public.license_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID UNIQUE REFERENCES public.businesses(id) ON DELETE SET NULL,
  company_name VARCHAR(150) NOT NULL,
  contact_name VARCHAR(120) NOT NULL DEFAULT '',
  email VARCHAR(150) NOT NULL DEFAULT '',
  phone VARCHAR(25) NOT NULL DEFAULT '',
  partner_name VARCHAR(150),
  payment_status VARCHAR(12) NOT NULL DEFAULT 'Paid'
    CHECK (payment_status IN ('Paid', 'Unpaid', 'Overdue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_license_clients_company
  ON public.license_clients (lower(company_name));

-- Subscription plan names live in Supabase rather than localStorage.
-- Product entitlements/device limits can be added after those rules are decided.
CREATE TABLE IF NOT EXISTS public.license_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(80) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.license_plans (name)
VALUES ('Basic'), ('Pro'), ('Enterprise')
ON CONFLICT (name) DO NOTHING;

-- One row per issued key. The raw key is never stored; Edge Functions generate
-- a random key, hash it, store the hash, and return the raw key once to the CEO.
CREATE TABLE IF NOT EXISTS public.licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.license_clients(id) ON DELETE SET NULL,
  plan_id UUID NOT NULL REFERENCES public.license_plans(id) ON DELETE RESTRICT,
  license_key_hash TEXT NOT NULL UNIQUE
    CHECK (license_key_hash ~ '^[0-9a-f]{64}$'),
  license_key_prefix VARCHAR(32) NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at DATE,
  activated_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  status VARCHAR(12) NOT NULL DEFAULT 'enabled'
    CHECK (status IN ('enabled', 'suspended', 'revoked')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (expires_at IS NULL OR expires_at >= issued_at::date)
);

CREATE INDEX IF NOT EXISTS idx_licenses_client_id
  ON public.licenses (client_id);
CREATE INDEX IF NOT EXISTS idx_licenses_plan_status
  ON public.licenses (plan_id, status);
CREATE INDEX IF NOT EXISTS idx_licenses_expires_at
  ON public.licenses (expires_at);

-- Tracks the app installations that have redeemed a key. There is no device
-- cap in this first schema; decide that policy before adding a device limit.
CREATE TABLE IF NOT EXISTS public.license_activations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_id UUID NOT NULL REFERENCES public.licenses(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  device_fingerprint_hash TEXT NOT NULL,
  device_name VARCHAR(120),
  activated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deactivated_at TIMESTAMPTZ,
  UNIQUE (license_id, device_fingerprint_hash)
);

CREATE INDEX IF NOT EXISTS idx_license_activations_business
  ON public.license_activations (business_id);
CREATE INDEX IF NOT EXISTS idx_license_activations_license
  ON public.license_activations (license_id);

-- Record key creation, assignment/redemption, renewals, suspensions, and revokes.
CREATE TABLE IF NOT EXISTS public.license_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  license_id UUID REFERENCES public.licenses(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action VARCHAR(24) NOT NULL
    CHECK (action IN ('created', 'assigned', 'redeemed', 'renewed', 'suspended', 'reactivated', 'revoked', 'activated', 'deactivated')),
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_license_audit_logs_license_created
  ON public.license_audit_logs (license_id, created_at DESC);

-- CEO role check for RLS; independent of Zakhira's business_members roles.
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins AS pa
    WHERE pa.user_id = (SELECT auth.uid())
      AND pa.is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;

-- updated_at triggers for editable CEO Portal records.
CREATE OR REPLACE FUNCTION public.set_license_records_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_license_clients_updated_at ON public.license_clients;
CREATE TRIGGER trg_license_clients_updated_at
  BEFORE UPDATE ON public.license_clients
  FOR EACH ROW EXECUTE FUNCTION public.set_license_records_updated_at();

DROP TRIGGER IF EXISTS trg_license_plans_updated_at ON public.license_plans;
CREATE TRIGGER trg_license_plans_updated_at
  BEFORE UPDATE ON public.license_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_license_records_updated_at();

DROP TRIGGER IF EXISTS trg_licenses_updated_at ON public.licenses;
CREATE TRIGGER trg_licenses_updated_at
  BEFORE UPDATE ON public.licenses
  FOR EACH ROW EXECUTE FUNCTION public.set_license_records_updated_at();

-- RLS: CEO Portal users can manage these records only if explicitly allow-listed.
-- Desktop users must use server-side Edge Functions for redeem/status checks;
-- they should not directly SELECT key hashes or modify activation records.
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_activations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS platform_admins_read ON public.platform_admins;
CREATE POLICY platform_admins_read
  ON public.platform_admins FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_platform_admin());

DROP POLICY IF EXISTS license_clients_admin_manage ON public.license_clients;
CREATE POLICY license_clients_admin_manage
  ON public.license_clients FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS license_plans_admin_manage ON public.license_plans;
CREATE POLICY license_plans_admin_manage
  ON public.license_plans FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS licenses_admin_manage ON public.licenses;
CREATE POLICY licenses_admin_manage
  ON public.licenses FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS license_activations_admin_read ON public.license_activations;
CREATE POLICY license_activations_admin_read
  ON public.license_activations FOR SELECT TO authenticated
  USING (public.is_platform_admin());

DROP POLICY IF EXISTS license_audit_logs_admin_read ON public.license_audit_logs;
CREATE POLICY license_audit_logs_admin_read
  ON public.license_audit_logs FOR SELECT TO authenticated
  USING (public.is_platform_admin());

REVOKE ALL ON TABLE public.platform_admins,
  public.license_clients,
  public.license_plans,
  public.licenses,
  public.license_activations,
  public.license_audit_logs
FROM PUBLIC, anon;

GRANT SELECT ON TABLE public.platform_admins TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.license_clients TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.license_plans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.licenses TO authenticated;
GRANT SELECT ON TABLE public.license_activations TO authenticated;
GRANT SELECT ON TABLE public.license_audit_logs TO authenticated;

GRANT ALL ON TABLE public.platform_admins,
  public.license_clients,
  public.license_plans,
  public.licenses,
  public.license_activations,
  public.license_audit_logs
TO service_role;

COMMIT;

-- After the CEO signs in once and exists in auth.users, bootstrap that user as owner:
-- Run this once in Supabase SQL Editor, replacing the UUID with auth.users.id.
-- INSERT INTO public.platform_admins (user_id, role)
-- VALUES ('PASTE_AUTH_USER_UUID_HERE', 'owner')
-- ON CONFLICT (user_id) DO UPDATE SET role = 'owner', is_active = TRUE;
BEGIN;

ALTER TABLE public.license_plans
  ADD COLUMN IF NOT EXISTS monthly_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS yearly_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS popular BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.license_plans
  DROP CONSTRAINT IF EXISTS license_plans_monthly_price_nonnegative;

ALTER TABLE public.license_plans
  ADD CONSTRAINT license_plans_monthly_price_nonnegative
  CHECK (monthly_price >= 0);

ALTER TABLE public.license_plans
  DROP CONSTRAINT IF EXISTS license_plans_yearly_price_nonnegative;

ALTER TABLE public.license_plans
  ADD CONSTRAINT license_plans_yearly_price_nonnegative
  CHECK (yearly_price >= 0);

ALTER TABLE public.license_plans
  DROP CONSTRAINT IF EXISTS license_plans_features_array;

ALTER TABLE public.license_plans
  ADD CONSTRAINT license_plans_features_array
  CHECK (jsonb_typeof(features) = 'array');

-- Keep the existing seeded plans compatible with the current UI.
UPDATE public.license_plans
SET
  monthly_price = CASE lower(name)
    WHEN 'basic' THEN 99
    WHEN 'pro' THEN 199
    WHEN 'enterprise' THEN 999
    ELSE monthly_price
  END,
  yearly_price = CASE lower(name)
    WHEN 'basic' THEN 990
    WHEN 'pro' THEN 1990
    WHEN 'enterprise' THEN 9990
    ELSE yearly_price
  END,
  features = CASE lower(name)
    WHEN 'basic' THEN '["Up to 5 users", "Basic reports", "Email support", "Standard features"]'::jsonb
    WHEN 'pro' THEN '["Up to 20 users", "Advanced reports", "Priority support", "Advanced features"]'::jsonb
    WHEN 'enterprise' THEN '["Unlimited users", "Custom reports", "24/7 support", "All features included"]'::jsonb
    ELSE features
  END
WHERE lower(name) IN ('basic', 'pro', 'enterprise');

COMMIT;
BEGIN;

CREATE TABLE IF NOT EXISTS public.license_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL UNIQUE,
  type VARCHAR(24) NOT NULL DEFAULT 'Business Partner'
    CHECK (type IN ('Business Partner', 'Sales Partner')),
  contact VARCHAR(120) NOT NULL DEFAULT '',
  email VARCHAR(150) NOT NULL DEFAULT '',
  phone VARCHAR(25) NOT NULL DEFAULT '',
  company VARCHAR(150) NOT NULL DEFAULT '',
  commission_rate NUMERIC(5, 2) NOT NULL DEFAULT 0
    CHECK (commission_rate >= 0 AND commission_rate <= 100),
  payment_terms VARCHAR(24) NOT NULL DEFAULT 'Monthly',
  revenue NUMERIC(12, 2) NOT NULL DEFAULT 0,
  commission_earned NUMERIC(12, 2) NOT NULL DEFAULT 0,
  commission_pending NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status VARCHAR(12) NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'Inactive')),
  since DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_license_partners_name
  ON public.license_partners (lower(name));

-- Keep updated_at current when a partner is edited.
CREATE OR REPLACE FUNCTION public.set_license_partners_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_license_partners_updated_at ON public.license_partners;
CREATE TRIGGER trg_license_partners_updated_at
  BEFORE UPDATE ON public.license_partners
  FOR EACH ROW EXECUTE FUNCTION public.set_license_partners_updated_at();

-- This matches the current two-key/no-Supabase-auth setup.
-- For production, replace this with authenticated/admin-only RLS policies.
ALTER TABLE public.license_partners DISABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.license_partners TO anon, authenticated;

COMMIT;
BEGIN;

ALTER TABLE public.license_clients
  ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS login_created_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_license_clients_auth_user_id
  ON public.license_clients (auth_user_id)
  WHERE auth_user_id IS NOT NULL;

COMMIT;
ALTER TABLE public.license_clients
  ADD COLUMN IF NOT EXISTS plan VARCHAR(100) NOT NULL DEFAULT 'Basic',
  ADD COLUMN IF NOT EXISTS license_key VARCHAR(255),
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS expiry_date DATE;

UPDATE public.license_clients
SET start_date = COALESCE(start_date, created_at::date)
WHERE start_date IS NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.license_clients TO anon, authenticated;
CREATE TABLE IF NOT EXISTS public.licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(120) NOT NULL UNIQUE,
  client_id UUID NULL REFERENCES public.license_clients(id) ON DELETE SET NULL,
  plan_id UUID NULL REFERENCES public.license_plans(id) ON DELETE SET NULL,
  plan_name VARCHAR(120) NOT NULL DEFAULT 'Basic',
  issued_at DATE NOT NULL DEFAULT CURRENT_DATE,
  expires_at DATE NULL,
  activated_at DATE NULL,
  revoked_at DATE NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_licenses_client_id ON public.licenses(client_id);
CREATE INDEX IF NOT EXISTS idx_licenses_plan_id ON public.licenses(plan_id);
CREATE INDEX IF NOT EXISTS idx_licenses_status_dates ON public.licenses(expires_at, revoked_at, activated_at);

ALTER TABLE public.licenses DISABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.licenses TO anon, authenticated;
CREATE TABLE IF NOT EXISTS public.licenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(120) NOT NULL UNIQUE,
  client_id UUID NULL REFERENCES public.license_clients(id) ON DELETE SET NULL,
  plan_id UUID NULL REFERENCES public.license_plans(id) ON DELETE SET NULL,
  plan_name VARCHAR(120) NOT NULL DEFAULT 'Basic',
  issued_at DATE NOT NULL DEFAULT CURRENT_DATE,
  expires_at DATE NULL,
  activated_at DATE NULL,
  revoked_at DATE NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_licenses_client_id ON public.licenses(client_id);
CREATE INDEX IF NOT EXISTS idx_licenses_plan_id ON public.licenses(plan_id);
CREATE INDEX IF NOT EXISTS idx_licenses_status_dates ON public.licenses(expires_at, revoked_at, activated_at);

ALTER TABLE public.licenses DISABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.licenses TO anon, authenticated;
-- Required for minute/hour/day-accurate license expiry.
-- DATE columns cannot preserve time, so convert them to timestamptz.
ALTER TABLE public.licenses
  ALTER COLUMN issued_at TYPE TIMESTAMPTZ
    USING issued_at::timestamptz,
  ALTER COLUMN expires_at TYPE TIMESTAMPTZ
    USING CASE
      WHEN expires_at IS NULL THEN NULL
      ELSE expires_at::timestamptz
    END;

-- Existing date-only values remain valid and will be interpreted at midnight.
BEGIN;

-- Exact time support for license creation, editing, and expiry.
ALTER TABLE public.licenses
  ALTER COLUMN issued_at TYPE TIMESTAMPTZ
    USING issued_at::timestamptz,
  ALTER COLUMN expires_at TYPE TIMESTAMPTZ
    USING CASE WHEN expires_at IS NULL THEN NULL ELSE expires_at::timestamptz END;

-- A revoke action can carry an explicit start/end period for audit and UI display.
ALTER TABLE public.licenses
  ADD COLUMN IF NOT EXISTS revoke_start_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revoke_end_at TIMESTAMPTZ;

ALTER TABLE public.licenses
  DROP CONSTRAINT IF EXISTS licenses_revoke_period_valid;

ALTER TABLE public.licenses
  ADD CONSTRAINT licenses_revoke_period_valid
  CHECK (
    revoke_start_at IS NULL
    OR revoke_end_at IS NULL
    OR revoke_end_at > revoke_start_at
  );

CREATE INDEX IF NOT EXISTS idx_licenses_revoke_period
  ON public.licenses (revoke_start_at, revoke_end_at);

COMMIT;
BEGIN;

-- Exact time support for license creation, editing, and expiry.
ALTER TABLE public.licenses
  ALTER COLUMN issued_at TYPE TIMESTAMPTZ
    USING issued_at::timestamptz,
  ALTER COLUMN expires_at TYPE TIMESTAMPTZ
    USING CASE WHEN expires_at IS NULL THEN NULL ELSE expires_at::timestamptz END;

-- A revoke action can carry an explicit start/end period for audit and UI display.
ALTER TABLE public.licenses
  ADD COLUMN IF NOT EXISTS revoke_start_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revoke_end_at TIMESTAMPTZ;

ALTER TABLE public.licenses
  DROP CONSTRAINT IF EXISTS licenses_revoke_period_valid;

ALTER TABLE public.licenses
  ADD CONSTRAINT licenses_revoke_period_valid
  CHECK (
    revoke_start_at IS NULL
    OR revoke_end_at IS NULL
    OR revoke_end_at > revoke_start_at
  );

CREATE INDEX IF NOT EXISTS idx_licenses_revoke_period
  ON public.licenses (revoke_start_at, revoke_end_at);

COMMIT;

