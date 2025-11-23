CREATE VIEW matches_view AS
SELECT 
  r1.liker_id AS user1_id,
  r1.liked_id AS user2_id
FROM 
  relations r1
JOIN 
  relations r2
  ON r1.liker_id = r2.liked_id AND r1.liked_id = r2.liker_id
WHERE 
  r1.status = 'liked' AND
  r2.status = 'liked' AND
  r1.liker_id < r1.liked_id; -- to ensure there is one instance of the pairs

CREATE OR REPLACE FUNCTION get_user_matches()
RETURNS TABLE (
  auth_user_id INT,
  first_name VARCHAR(255)
)
AS $$
BEGIN
  RETURN QUERY
  SELECT u.auth_user_id, u.first_name
  FROM matches_view m
  JOIN users u 
    ON u.auth_user_id = 
      CASE 
        WHEN m.user1_id = get_current_auth_user_id() THEN m.user2_id
        WHEN m.user2_id = get_current_auth_user_id() THEN m.user1_id
      END
  WHERE m.user1_id = get_current_auth_user_id()
      OR m.user2_id = get_current_auth_user_id();
END;
$$ LANGUAGE plpgsql;

DROP POLICY "either user can only INSERT own row on messages table" on messages;

CREATE POLICY "can only INSERT on message table if not blocked & chat_message is matched"
ON messages
FOR INSERT
TO public
WITH CHECK (
  (
    get_current_auth_user_id() = for_user_id 
    OR get_current_auth_user_id() = by_user_id
    OR kind = 'system_message'
  ) AND (
    kind = 'system_message'
    OR EXISTS (
      SELECT 2 FROM users u WHERE u.auth_user_id = for_user_id OR u.auth_user_id = by_user_id
    )
  ) AND (
    kind != 'chat_message'
    OR EXISTS (
      SELECT 1 FROM matches_view mv
      WHERE (
        (mv.user1_id = by_user_id AND mv.user2_id = for_user_id)
        OR (mv.user1_id = for_user_id AND mv.user2_id = by_user_id)
      )
    )
  )
);
