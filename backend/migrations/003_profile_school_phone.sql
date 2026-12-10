-- +goose Up
-- Optional signup details. Private: only the admin stats endpoint returns them.
ALTER TABLE profiles ADD COLUMN school_name TEXT NULL;
ALTER TABLE profiles ADD COLUMN phone TEXT NULL;

-- +goose Down
ALTER TABLE profiles DROP COLUMN IF EXISTS school_name;
ALTER TABLE profiles DROP COLUMN IF EXISTS phone;
