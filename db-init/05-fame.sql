CREATE OR REPLACE VIEW fame_ratings AS
SELECT
  u.id AS auth_user_id,
  ROUND(
      COUNT(*) FILTER (WHERE r.status = 'liked')::NUMERIC
      / NULLIF(COUNT(*), 0),
      3
    ) AS fame_rating
FROM auth_users u
LEFT JOIN relations r ON u.id = r.liked_id
GROUP BY u.id;


SELECT * from fame_ratings;