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


CREATE OR REPLACE FUNCTION get_users_pref_score_to(selected_user_id INT)
RETURNS TABLE (
  auth_user_id INT,
  pref_score INT
)
AS $$
BEGIN
  RETURN QUERY
  WITH selected_user AS (
    SELECT gender AS sel_gender, preference AS sel_pref
    FROM users
    WHERE users.auth_user_id = selected_user_id
  )
  SELECT
    u.auth_user_id,
    CASE
      WHEN u.preference = s.sel_gender AND u.gender = s.sel_pref THEN 100
      WHEN u.gender = s.sel_pref THEN 10
      WHEN u.preference = s.sel_gender THEN 5
      ELSE 0
    END AS pref_score
  FROM users u, selected_user s
  WHERE u.auth_user_id != selected_user_id;
END;
$$ LANGUAGE plpgsql;

-- SELECT * FROM get_users_gender_pref_score_to(1016);


---------------

-- distance multiplier exponent math graphed here
-- https://www.desmos.com/calculator#:~:text=Explore%20math%20with%20our%20beautiful%2C%20free%20online%20graphing,algebraic%20equations%2C%20add%20sliders%2C%20animate%20graphs%2C%20and%20more.

-- SELECT i.auth_user_id
-- 	, interest_score
-- 	, pref_score
-- 	, fame_rating + 1 as fame_multiplier
-- 	, EXP(-0.0115 * distance_km + 1) AS distance_multiplier
-- FROM get_users_interest_score_to(1016) as i
-- JOIN get_users_pref_score_to(1016) AS p ON i.auth_user_id = p.auth_user_id
-- JOIN get_users_distance_to(1016) AS d ON d.auth_user_id = i.auth_user_id
-- JOIN fame_view AS f ON f.auth_user_id = i.auth_user_id
-- ;


CREATE OR REPLACE FUNCTION get_users_match_score_to(selected_user_id INT)
RETURNS TABLE (
  auth_user_id INT,
  match_score DOUBLE PRECISION
)
AS $$
BEGIN
  RETURN QUERY
  SELECT
    r.auth_user_id,
    (r.interest_score + r.pref_score) * r.fame_multiplier * r.distance_multiplier
  FROM
    (
      SELECT i.auth_user_id
        , interest_score
        , pref_score
        , fame_rating + 1 as fame_multiplier
        , EXP(-0.0115 * distance_km + 1) AS distance_multiplier
      FROM get_users_interest_score_to(selected_user_id) as i
      JOIN get_users_pref_score_to(selected_user_id) AS p ON i.auth_user_id = p.auth_user_id
      JOIN get_users_distance_to(selected_user_id) AS d ON d.auth_user_id = i.auth_user_id
      JOIN fame_view AS f ON f.auth_user_id = i.auth_user_id
    ) AS r
  WHERE
    r.auth_user_id != selected_user_id;
END;
$$ LANGUAGE plpgsql;

-- SELECT * FROM get_users_match_score_to(1016) ORDER BY match_score DESC;