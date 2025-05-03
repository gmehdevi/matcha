# Matcha Ts
* Fronted
    Vue + Vuetify
* Backend
    node.js + nest.js + socket.io

DB: Postgresql

    * Image
        owner: user_id
        url: string
    * Views
        viewer: user_id
        viewed: user_id
    * Likes
        liker: user_id
        liked: user_id
    * Match:
        user_a: user_id
        user_b: user_id
    * Block:
        blocker: user_id
        blocked: user_id
    * Report:
        reporter: user_id
        reported: user_id
    * Message

room: Match
user: user_id
message: string
created: Timestamp

    * User:

gender: Gender,
preference: Gender,
interests: [Tag],
profile: Image,
pictures: [Image],
last_connect: TimeStamp,
first_name: string
last_name: string 

    * AuthUser;
        user: user_id
        password: string
        email: string
        session_token: UUDI
    * session_token: UUDI

api

```
post /users/ - makes a new user, in body email, password, first_name, last_name
put /users/id - update user object
get /users/id - gets their User object
delete /users/id
get /users/ - gets all users

post /likes/id - of user to like
delete /likes/id - of user to unlike
get /likes/

get /matches/ - get a list of matches
```
Identifying the current user is handled by the session token.

