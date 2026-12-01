-- Donor wall: donors opt in to appear on the homepage and describe themselves
-- from their dashboard. Nothing is shown unless showOnWall is true.
ALTER TABLE "DonorProfile"
  ADD COLUMN IF NOT EXISTS "showOnWall" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "publicName" text,
  ADD COLUMN IF NOT EXISTS "donorType" text,
  ADD COLUMN IF NOT EXISTS "publicBio" text,
  ADD COLUMN IF NOT EXISTS "publicLogoUrl" text,
  ADD COLUMN IF NOT EXISTS "publicLocation" text,
  ADD COLUMN IF NOT EXISTS "publicWebsite" text;

CREATE INDEX IF NOT EXISTS "DonorProfile_showOnWall_idx" ON "DonorProfile" ("showOnWall") WHERE "showOnWall";
