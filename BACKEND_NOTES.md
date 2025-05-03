# Backend

## Docker commands

```
docker compose up
```

## pgAdmin:
1. Visit http://localhost:5050
2. Login 
    ```
    email: PGADMIN_EMAIL from .env
    password : PGADMIN_PASSWORD from .env
    ```
3. Add a new server in the pgAdmin UI:
    ```
    Add server -
    Name: matcha

    Connection tab - 
    Host name: postgres
    Port: 5432
    Username: POSTGRES_SUPERUSER from .env
    Password: POSTGRES_SUPERUSER_PASSWORD from .env
    check save password
    ```
