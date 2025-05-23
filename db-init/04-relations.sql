CREATE TABLE relations (
  liker_id INT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, 
  liked_id INT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'viewed' CHECK (status IN ('viewed', 'liked', 'unliked')),
  PRIMARY KEY (liker_id, liked_id)
);

CREATE INDEX idx_liked_liked_id ON relations(liked_id);

--- RLS policies

ALTER TABLE blocked ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated users can SELECT own relations"
ON relations
FOR SELECT
TO public
USING (
  is_authenticated()
  -- TODO : decide how to handle this access, it's required for fame calc to select everything and lots of duplication with user access
  -- AND (
  --   (
  --     liker_id = get_current_auth_user_id()
  --     OR liked_id = get_current_auth_user_id()
  --   ) AND (
  --     NOT EXISTS (
  --       SELECT 1 FROM blocked WHERE
  --       (liker_id = blocker_id OR liked_id = blocked_id)
  --        OR 
  --       (liker_id = blocked_id OR liked_id = blocker_id)
  --     )
  --   )
  -- )
);

CREATE POLICY "user can INSERT own row on relations"
ON relations
FOR INSERT
TO public
WITH CHECK (liker_id = get_current_auth_user_id());

CREATE POLICY "user can DELETE own row on relations"
ON relations
FOR DELETE
TO public
USING (liker_id = get_current_auth_user_id());

CREATE POLICY "user can UPDATE own row on relations"
ON relations
FOR UPDATE
TO public
USING (liker_id = get_current_auth_user_id())
WITH CHECK (liker_id = get_current_auth_user_id());