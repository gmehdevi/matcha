CREATE OR REPLACE FUNCTION get_users_distance_to(selected_user_id INT)
RETURNS TABLE (
  auth_user_id INT,
  distance_km DOUBLE PRECISION
)
AS $$
BEGIN
  RETURN QUERY
  WITH selected_user AS (
    SELECT location FROM users WHERE users.auth_user_id = selected_user_id
  )
  SELECT
    u.auth_user_id,
    (u.location <@> s.location) * 1.609344 AS distance_km -- Convert miles to kilometers 
  FROM
    users u,
    selected_user s
  WHERE
    u.auth_user_id != selected_user_id;
END;
$$ LANGUAGE plpgsql;

-- SELECT d.distance_km, u.* FROM get_users_distance_to(1016) AS d
-- JOIN users AS u ON d.auth_user_id = u.auth_user_id
-- ORDER BY distance_km ASC;