-- Init basic user table

CREATE TABLE auth_users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  session_token UUID
);

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  auth_user_id INT NOT NULL UNIQUE REFERENCES auth_users(id) ON DELETE CASCADE,
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  gender VARCHAR(20),
  preference VARCHAR(20),
  last_connect TIMESTAMP
);

-- Helper FUNCTIONS

-- Verify the current user is authenticated
CREATE OR REPLACE FUNCTION is_authenticated()
RETURNS BOOLEAN AS $$
DECLARE
  _email TEXT;
  _token UUID;
BEGIN
  -- Retrieve the current session settings, must be set before a query with SET LOCAL
  _email := current_setting('rls.email', true);
  _token := (current_setting('rls.session_token', true))::uuid;

  RETURN EXISTS (
    SELECT 1 FROM auth_users
    WHERE email = _email
    AND session_token = _token
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get the current user id from the set rls session setting, eg
-- SET LOCAL rls.session_token = '88c5e402-272d-411d-bcf1-3e487e233d6a';
-- SET LOCAL rls.email = 'foobar@gmail.com';
-- SELECT * FROM get_current_auth_user_id();
-- > 1
CREATE OR REPLACE FUNCTION get_current_auth_user_id()
RETURNS INTEGER AS $$
DECLARE
  _email TEXT;
  _token UUID;
BEGIN
  _email := current_setting('rls.email', true);
  _token := (current_setting('rls.session_token', true))::uuid;

  RETURN (
    SELECT id FROM auth_users
    WHERE email = _email
    AND session_token = _token
  ); 
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS policies for the user tables

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated users can SELECT on users table"
ON users
FOR SELECT
TO public
USING (is_authenticated()); -- TODO add filter by blocked

CREATE POLICY "a user can only INSERT own row on users tabe"
ON users
FOR INSERT
TO public
WITH CHECK (get_current_auth_user_id() = auth_user_id);

CREATE POLICY "a user can only UPDATE own row on users tabe"
ON users
FOR UPDATE
TO public
USING (get_current_auth_user_id() = auth_user_id) -- only update if is good
WITH CHECK (get_current_auth_user_id() = auth_user_id); -- check id is correct after update

CREATE POLICY "a user can only DELETE own row on users tabe"
ON users
FOR UPDATE
TO public
USING (get_current_auth_user_id() = auth_user_id);
