CREATE TABLE messages (
  message_id SERIAL PRIMARY KEY,
  for_user_id INT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  by_user_id INT REFERENCES auth_users(id) ON DELETE CASCADE,
  seen BOOLEAN DEFAULT false,
  kind VARCHAR(20) NOT NULL CHECK (kind IN ('notification', 'chat_message', 'system_message')),
  content TEXT,
  created_on TIMESTAMP DEFAULT current_timestamp
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "either users can SELECT on messages table"
ON messages
FOR SELECT
TO public
USING (get_current_auth_user_id() = for_user_id 
      OR get_current_auth_user_id() = by_user_id);

CREATE POLICY "either user can only INSERT own row on messages table"
ON messages
FOR INSERT
TO public
WITH CHECK (get_current_auth_user_id() = for_user_id 
             OR get_current_auth_user_id() = by_user_id
             OR kind = 'system_message');

CREATE POLICY "a user can set seen to true on UPDATE to messages table"
ON messages
FOR UPDATE
TO public
USING (get_current_auth_user_id() = for_user_id)
WITH CHECK (get_current_auth_user_id() = for_user_id);

-- https://github.com/orgs/supabase/discussions/656#discussioncomment-4974429

CREATE OR REPLACE FUNCTION restrict_seen_to_true_only()
RETURNS trigger AS $$
BEGIN
  -- Prevent changing any column except 'seen'
  IF NEW.message_id <> OLD.message_id
     OR NEW.for_user_id <> OLD.for_user_id
     OR NEW.by_user_id <> OLD.by_user_id
     OR NEW.content <> OLD.content
     OR NEW.kind <> OLD.kind
     OR NEW.created_on <> OLD.created_on
     OR NEW.seen = false
     THEN RAISE EXCEPTION 'Only the "seen" column can be updated.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER only_allow_seen_update
BEFORE UPDATE ON messages
FOR EACH ROW
EXECUTE FUNCTION restrict_seen_to_true_only();


CREATE POLICY "either user can DELETE the message"
ON messages
FOR DELETE
TO public
USING (get_current_auth_user_id() = for_user_id
      OR get_current_auth_user_id() = by_user_id);
