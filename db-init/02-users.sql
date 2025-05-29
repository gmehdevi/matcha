-- Init basic user table

CREATE TABLE auth_users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL, -- for UNIQUE postgres makes an index, so lookup is fast
  password VARCHAR(255) NOT NULL,
  -- verified BOOLEAN,
  -- token TEXT
);

-- SEND EMAIL VERIFICATION LINK ON SIGNUP REQUEST
-- account is not valid until link is clicked
-- account is not valid until profile pic is selected
-- on link click send request to verify with body the secret token
-- check token matches database and user is authed


-- LAST CONNECTED
-- NEED TO TELL IF A USER IS CURRETLY CONNECTED, TIED TO WS

-- SPECIAL MESSAGE FOR LIKE BACK

-- ON PROFILE VIEW
-- THE GET TO USER/ID should return relation status between then, i viewed 

CREATE TABLE users (
  -- username VARCHAR(20),
  auth_user_id INT NOT NULL UNIQUE REFERENCES auth_users(id) ON DELETE CASCADE PRIMARY KEY,
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  gender VARCHAR(20) CHECK (gender IN ('other', 'male', 'female')),
  preference VARCHAR(20) CHECK (preference IN ('other', 'male', 'female')),
  last_connect TIMESTAMP,
  bio TEXT,
  profile TEXT,
  birthday DATE,
  interests TEXT[] DEFAULT '{}',
  pictures TEXT[] DEFAULT '{}',
  location point
);

-- Helper FUNCTIONS

-- Verify the current user is authenticated
CREATE OR REPLACE FUNCTION is_authenticated()
RETURNS BOOLEAN AS $$
DECLARE
  _authId INTEGER;
BEGIN
  -- Retrieve the current session settings, must be set before a query with SET LOCAL
  _authId := nullif(current_setting('rls.authId', true), '')::INTEGER;

  RETURN EXISTS (
    SELECT 1 FROM auth_users
    WHERE id = _authId
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get the current user id from the set rls session setting, eg
-- SET ROLE match_user
-- SET LOCAL rls.authId = '42';
-- SELECT * FROM get_current_auth_user_id();
-- > 1
CREATE OR REPLACE FUNCTION get_current_auth_user_id()
RETURNS INTEGER AS $$
BEGIN
  RETURN (nullif(current_setting('rls.authId', true), '')::INTEGER); 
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
