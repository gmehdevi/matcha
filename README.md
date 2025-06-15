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