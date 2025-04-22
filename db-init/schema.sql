CREATE TABLE auth_users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  session_token UUID
);

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  auth_user_id INT NOT NULL UNIQUE REFERENCES auth_users(id) ON DELETE CASCADE,
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  gender VARCHAR(20),
  preference VARCHAR(20),
  last_connect TIMESTAMP
);