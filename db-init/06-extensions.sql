
--- to enable the <@> operator we need these extensions
-- cube          : Adds support for multi-dimensional cube types (needed internally by earthdistance)
-- earthdistance : Adds geospatial functions and operators like <@>

CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;

-- and these extensions are already installed with the postgres container

-- distance in miles between (lat1, lon1) and (lat2, lon2)
-- SELECT point(40.7128, -74.0060) <@> point(34.0522, -118.2437);
-- another example
-- SELECT * FROM users WHERE point(42.1465,6.4415) <@> location <= 50 * 0.62137119;
-- here we convert comparison point to miles for the operator


-- can alos add extension to fuzzy match words, works with minor typos
-- CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- can create index if tsearch gets to be slow
-- CREATE INDEX users_interests_tsv_idx
--   ON users USING GIN (to_tsvector('english', array_to_string(interests, ' ')));