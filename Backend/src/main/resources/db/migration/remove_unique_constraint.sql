-- Remove unique constraint that prevents multiple declined/accepted invitations
-- This allows maintaining invitation history while still preventing duplicate pending invitations via code validation

ALTER TABLE workspace_invitations DROP CONSTRAINT IF EXISTS ukmolwjn3u5mnma66pq2l4f9im5;