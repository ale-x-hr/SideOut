-- ============================================================
-- Migration 001: Admin system
-- Apply in Supabase SQL editor or via supabase db push
-- ============================================================

-- 1. Track who created each organisation
ALTER TABLE organizations
  ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES auth.users(id);

-- 2. Mark admins inside each org membership
ALTER TABLE member_organizations
  ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Backfill: if creator_id is already set on any org, promote them.
--    Safe to run multiple times (upsert semantics).
UPDATE member_organizations mo
SET    is_admin = TRUE
FROM   organizations o
WHERE  o.id         = mo.org_id
  AND  o.creator_id = mo.member_id;
