# Matcha

Start development with docker, you can also launch it from a wsl instance, but first run the env generation script, it also makes a database init sql script with a generated password, it's importatnt this file is present when initilising the database. You can follow the instruciton in [BACKEND_NOTES.md](BACKEND_NOTES.md) for setting up the conneciton to pgAdmin.

```
./make.sh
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
./make.sh clean
```

Some links:
```bash
# frontend
http://localhost:5173/

# backend
http://localhost:3000/api

# pgadmin
http://localhost:5050/
```

---

```bash
# install on school pc
docker run --rm -v .:/app -w/app node npm i
```

# Chat sockets

## Socket Events
### Client → Server

`get_conversations`	none	ConversationSummary[]

`get_messages`	{ conversationId: string } & MessageQueryDto	Message[]

`mark_seen`	{ conversationId: string } & MarkMessagesSeenDto	none / updated summary

`new_message`	{ conversationId: string; content: string }	saved Message + broadcasts

### Server → Client

`conversations`	ConversationSummary[]	response to get_conversations and on update

`messages`	Message[]	response to get_messages

`message`	single Message



### Setting up Gmail to send emails

We are using gmail as the email client, the account needs to have 2fa enabled. Then you give nodemailer the email address and the app password, generated with this https://myaccount.google.com/apppasswords

This stuff needs to be manually added to the .env once it's generated.

## RLS policies

Row Level Security policies allow filterning / access to be defined on a per row basis. We write an sql statment can needs to return true else access is blocked to the table.

The backend uses a system of RLS policies to handle access rights to user data. You can see this most basic implementation in `db-init/02-user.sql`, subsequent init statments build on this.


The idea is simple, create a bullet proof access policies for the users table, then whenever another resouce is accessed it's policy will first check for access to the user table. And the users table is accessed based on the blocked / authenticated status of the current user.

As an example (untested sql)

```psql
SET LOCAL rls.authId = '42';
SELECT * FROM users
```

The rls policy will use this info about the current user and apply it to each row of the table, if all uses in the table block/are blocked by user 42, then the statment will return empty.

