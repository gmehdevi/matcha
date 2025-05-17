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


---------------


CREATE OR REPLACE FUNCTION get_users_interest_score_to(selected_user_id INT)
RETURNS TABLE (
  auth_user_id INT,
  interest_score BIGINT
)
AS $$
BEGIN
  RETURN QUERY
  WITH selected_user_interests_vector AS (
    SELECT to_tsvector(n1) AS vec
    FROM unnest((SELECT interests FROM users WHERE users.auth_user_id = selected_user_id)) AS n1
  )
  SELECT
    u.auth_user_id,
    (
      SELECT COUNT(*)
      FROM (
        SELECT to_tsvector(n2) AS vec
        FROM unnest(u.interests) AS n2
        INTERSECT
        SELECT vec FROM selected_user_interests_vector
      ) AS common_interests
    ) AS interest_score
  FROM users u
  WHERE u.auth_user_id != selected_user_id;
END;
$$ LANGUAGE plpgsql;

-- SELECT * FROM get_users_interest_score_to(1016);

-- SELECT d.distance_km, u.* FROM get_users_distance_to(1016) AS d
-- JOIN users AS u ON d.auth_user_id = u.auth_user_id
-- ORDER BY distance_km ASC;

-- THIS IS WHAT IS LOOKS LIKE AS A STANDALONE QUERY

-- SELECT COUNT(*) AS match_count
--     FROM (
--     SELECT to_tsvector(n1)
--     FROM unnest((SELECT interests FROM users WHERE auth_user_id = 1016)) AS n1
--     INTERSECT
--     SELECT to_tsvector(n2)
--     FROM unnest((SELECT interests FROM users WHERE auth_user_id = 1021)) AS n2
-- ) AS common_vectors;

-- THIS IS IT

-- https://www.postgresql.org/docs/current/textsearch-controls.html


---------------

