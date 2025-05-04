-- Create blocked table using composite primary key and index for reverse lookup
CREATE TABLE blocked (
  blocker_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'blocked' CHECK (status IN ('blocked', 'reported')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (blocker_id, blocked_id)
);

-- Add index to speed up queries like: "who blocked me?"
CREATE INDEX idx_blocked_blocked_id ON blocked(blocked_id);


-- RLS policies

DROP POLICY "authenticated users can SELECT on users table" on users;

-- modify users select to filter by blocked
CREATE POLICY "authenticated users can SELECT non-blocked on users table"
ON users
FOR SELECT
TO public
USING (
  is_authenticated() 
  AND (
    auth_user_id = get_current_auth_user_id()
    OR NOT EXISTS (
      SELECT 1 
      FROM blocked 
      WHERE 
        (blocker_id = get_current_auth_user_id() AND blocked_id = auth_user_id)
        OR 
        (blocker_id = auth_user_id AND blocked_id = get_current_auth_user_id())
    )
  )
);


-- Only authenticated users can SELECT rows that involve them (either direction)
CREATE POLICY "authenticated users can SELECT their block relationships"
ON blocked
FOR SELECT
TO public
USING (
  is_authenticated()
  AND (
    blocker_id = get_current_auth_user_id()
    OR blocked_id = get_current_auth_user_id()
  )
);

ALTER TABLE blocked ENABLE ROW LEVEL SECURITY;

-- A user can INSERT only from themselves
CREATE POLICY "user can INSERT only if they are the blocker"
ON blocked
FOR INSERT
TO public
WITH CHECK (blocker_id = get_current_auth_user_id());

-- A user can DELETE only their own blocks
CREATE POLICY "user can DELETE only their own blocks"
ON blocked
FOR DELETE
TO public
USING (blocker_id = get_current_auth_user_id());

-- A user can UPDATE only their own blocks 
CREATE POLICY "user can UPDATE only their own blocks"
ON blocked
FOR UPDATE
TO public
USING (blocker_id = get_current_auth_user_id())
WITH CHECK (blocker_id = get_current_auth_user_id());
