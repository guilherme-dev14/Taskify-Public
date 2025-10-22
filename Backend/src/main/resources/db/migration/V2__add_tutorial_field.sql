-- Add has_completed_tutorial column to users table
-- This field tracks whether a user has completed the onboarding tutorial

-- Add column allowing NULL first
ALTER TABLE users
ADD COLUMN IF NOT EXISTS has_completed_tutorial BOOLEAN DEFAULT FALSE;

-- Update existing records to FALSE (users created before this migration)
UPDATE users
SET has_completed_tutorial = FALSE
WHERE has_completed_tutorial IS NULL;

-- Now make it NOT NULL
ALTER TABLE users
ALTER COLUMN has_completed_tutorial SET NOT NULL;

-- Set default for future inserts
ALTER TABLE users
ALTER COLUMN has_completed_tutorial SET DEFAULT FALSE;

-- Create index for faster queries on this field
CREATE INDEX IF NOT EXISTS idx_users_tutorial_status ON users(has_completed_tutorial);