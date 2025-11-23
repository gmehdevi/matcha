 -- Generated on Sat Nov 22 02:38:19 PM CET 2025
CREATE USER matcha_user WITH PASSWORD 'dcc0f691604d95d6316f8bc2176f44e7fca9ef189fcfbdb98a5c9db96239ab2e';

-- https://stackoverflow.com/questions/22483555/postgresql-give-all-permissions-to-a-user-on-a-postgresql-database
GRANT pg_read_all_data TO matcha_user;
GRANT pg_write_all_data TO matcha_user;
