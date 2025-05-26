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