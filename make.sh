#!/bin/bash

ENV_FILE=".env"
INIT_USER_FILE="db-init/01-init-databases-users.sql"

create_env_file() {

  echo "Generating $ENV_FILE with new secrets..."

  { printf "\
# Generated on $(date)

# --- General ---
NODE_ENV=development
APP_URL=http://localhost:5173

# --- PostgreSQL Superuser Credentials ---
POSTGRES_SUPERUSER=postgres_superuser
POSTGRES_SUPERUSER_PASSWORD=$(openssl rand -hex 32)

# --- Database Credentials ---
POSTGRES_DB=matcha
DB_USER=matcha_user
DB_PASSWORD=$(openssl rand -hex 32)

# --- Backend JWT Secret ---
JWT_SECRET=$(openssl rand -hex 32)

# --- Frontend Configuration ---
VITE_API_URL=http://localhost:3000/api

# --- pgAdmin Credentials ---
PGADMIN_EMAIL=admin@admin.com
PGADMIN_PASSWORD=$(openssl rand -hex 2)

# --- email credentials
GMAIL_EMAIL=
GOOGLE_APP_PASSWORD=
"
  } > "$ENV_FILE"

  echo "$ENV_FILE generated successfully"

  echo "MANUALLY ADD GMAIL EMAIL CREDENTIALS!!"
  # cp "$ENV_FILE" frontend/"$ENV_FILE"
  # cp "$ENV_FILE" backend/"$ENV_FILE"

  # echo "$ENV_FILE copied to frontend & backend"
}

create_init_user() {
echo "Generating database user init with variables from $ENV_FILE"
  { printf " -- Generated on $(date)
CREATE USER $DB_USER WITH PASSWORD \'$DB_PASSWORD\';

-- https://stackoverflow.com/questions/22483555/postgresql-give-all-permissions-to-a-user-on-a-postgresql-database
GRANT pg_read_all_data TO $DB_USER;
GRANT pg_write_all_data TO $DB_USER;
"
  } > "$INIT_USER_FILE"

  echo "$INIT_USER_FILE generated successfully"
}

if [ "$1" == 'dbreset' ]; then
    echo "Resetting postgres"
    docker container stop postgres
    docker container rm postgres
    docker volume rm matcha_postgres_data
    docker compose up -d
    sleep 5
    docker exec backend npm run seed 42
    exit
fi

if [ "$1" == 'restart' ]; then
    export $(grep -v '^#' $ENV_FILE | xargs)
    echo "Nuking project and reloading"
    docker compose rm -s -v -f
    docker volume rm matcha_postgres_data
    docker volume rm matcha_pgadmin_data
    docker network rm matcha_app-network
    docker compose up -d
    exit
fi

if [ "$1" == 'clean' ]; then
    echo "Cleaning project"
    docker rm -f $(docker ps -aq)
    docker compose rm -f -s -v 
    docker volume  rm -f matcha_postgres_data
    docker volume  rm -f matcha_pgadmin_data
    docker network rm -f matcha_app-network

    exit
fi


if [ "$1" == 'cleanenv' ]; then
  echo "Removing generated files: $ENV_FILE $INIT_USER_FILE"
  rm -f "$ENV_FILE" "$INIT_USER_FILE"
  exit
fi

if [ "$1" == 'genenv' ]; then
  echo "Generating env files ..."
  if [ -f "$ENV_FILE" ]; then
    read -p "$ENV_FILE already exists. Overwrite? (y/N): " confirm
    if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
      echo "Aborted. Existing $ENV_FILE not changed."
    else
      echo "Overwriting existing $ENV_FILE..."
      create_env_file
    fi
  else
      create_env_file
  fi

  # Use the (created or existing) .env and set the env variables for the shell from it
  if [ -f "$ENV_FILE" ]; then
  export $(grep -v '^#' $ENV_FILE | xargs)
    # The loaded env variables are used for this creation command, 
    # so that if an existing file is used we have the right passwords
    create_init_user
  else
    echo "Cannot generate init-users, no $ENV_FILE file found"
  fi

  exit
fi

if [ "$1" == 'seed' ]; then
  echo "Seeding database"
  docker exec backend npm run seed "$2"
  exit
fi

if [ "$1" == 'test' ]; then
  export $(grep -v '^#' $ENV_FILE | xargs)

  QUERY="DELETE FROM auth_users;"

  echo "Clearing database of all users"
  docker exec \
      -e POSTGRES_SUPERUSER="$POSTGRES_SUPERUSER" \
      -e POSTGRES_DB="$POSTGRES_DB" \
      -e PASSWORD="$POSTGRES_SUPERUSER_PASSWORD" \
        postgres psql \
      -U "$POSTGRES_SUPERUSER" \
      -d "$POSTGRES_DB" \
      -h localhost \
      --tuples-only \
      -c "$QUERY"

  docker exec backend apt-get install git

  echo "Launching tests in watch mode"
  docker exec backend npx jest
  exit
fi

if [ "$1" == 'bot' ]; then
  echo "Starting interaction bot"
  docker exec -it backend node splendidBot.mjs "$2"
  exit
fi

if [ "$1" == 'prod' ]; then
  echo "Starting stack in production mode"
  NODE_ENV=production docker compose up --build
  echo "Stack is starting with NODE_ENV=production"
  exit
fi

echo "Usage    ./make.sh [dbreset | restart | cleanenv | clean | genenv | seed {?number} | test | bot | prod]"
echo "typicaly ./make.sh genenv"
