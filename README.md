# Matcha

Start development with docker, you can also launch it from a wsl instance, but first run the env generation script, it also makes a database init sql script with a generated password, it's importatnt this file is present when initilising the database. You can follow the instruciton in [BACKEND_NOTES.md](BACKEND_NOTES.md) for setting up the conneciton to pgAdmin.

```
./gen_env.sh
```

Then start the container in detached mode
```
docker compose up -d 
```

If you want to wipe and restart everything.
```
docker compose rm -s -f 
# -s to stop containers
# -f to remove generated volumes
```

Remove generated env files.
```
./gen_env.sh clean
```

```bash
# install on school pc
docker run --rm -v .:/app -w/app node npm i
```
