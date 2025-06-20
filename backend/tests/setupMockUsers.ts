// setupTestUsers.ts
import * as request from "supertest";
import { users } from "./mockInteractionUsers";

const apiUrl = "http://localhost:3000/api";

type UserKey = keyof typeof users;

type UserRecord = { token: string; id: string };

type Store = Record<UserKey, UserRecord> & {
  as: (actorKey: UserKey) => RelationAPI & HttpVerbs & MessageAPI;
};

type RelationAPI = {
  like: (targetKey: UserKey) => request.Test;
  view: (targetKey: UserKey) => request.Test;
  unlike: (targetKey: UserKey) => request.Test;
  block: (targetKey: UserKey) => request.Test;
  report: (targetKey: UserKey) => request.Test;
};

type MessageAPI = {
  message: (targetKey: UserKey, message: string) => request.Test;
};

type HttpVerbs = {
  get: (url: string) => request.Test;
  post: (url: string) => request.Test;
  put: (url: string) => request.Test;
  delete: (url: string) => request.Test;
};

export function initMockUserStore(): Store {
  // Initialize empty users with empty tokens and ids
  const users: Record<UserKey, UserRecord> = {
    a: { token: "", id: "" },
    b: { token: "", id: "" },
    c: { token: "", id: "" },
    d: { token: "", id: "" },
    e: { token: "", id: "" },
    f: { token: "", id: "" },
  };

  // Define the `as()` method for chaining
  const as = (actorKey: UserKey) => {
    const actor = users[actorKey];

    const relation: RelationAPI = {
      like(targetKey: UserKey) {
        return request(apiUrl)
          .post(`/relations/${users[targetKey].id}`)
          .auth(actor.token, { type: "bearer" })
          .send({ status: "liked" });
      },

      view(targetKey: UserKey) {
        return request(apiUrl)
          .post(`/relations/${users[targetKey].id}`)
          .auth(actor.token, { type: "bearer" })
          .send({ status: "viewed" });
      },

      unlike(targetKey: UserKey) {
        return request(apiUrl)
          .post(`/relations/${users[targetKey].id}`)
          .auth(actor.token, { type: "bearer" })
          .send({ status: "unliked" });
      },

      block(targetKey: UserKey) {
        return request(apiUrl)
          .post(`/blocked/${users[targetKey].id}`)
          .auth(actor.token, { type: "bearer" })
          .send({ status: "blocked" });
      },

      report(targetKey: UserKey) {
        return request(apiUrl)
          .post(`/blocked/${users[targetKey].id}`)
          .auth(actor.token, { type: "bearer" })
          .send({ status: "reported" });
      },
    };

    const message = {
      message(targetKey: UserKey, message: string) {
        // console.log("SENDING MESSAGE", message);
        return request(apiUrl)
          .post(`/chat`)
          .auth(actor.token, { type: "bearer" })
          .send({ recipientId: users[targetKey].id, message });
      },
    };

    const verbs: HttpVerbs = {
      get(url) {
        return request(apiUrl).get(url).auth(actor.token, { type: "bearer" });
      },
      post(url) {
        return request(apiUrl).post(url).auth(actor.token, { type: "bearer" });
      },
      put(url) {
        return request(apiUrl).put(url).auth(actor.token, { type: "bearer" });
      },
      delete(url) {
        return request(apiUrl)
          .delete(url)
          .auth(actor.token, { type: "bearer" });
      },
    };

    return { ...relation, ...verbs, ...message };
  };

  // Return the store with the `.as()` method attached
  return {
    ...users,
    as,
  };
}

export async function createAndLoginMockUsers(
  store: Record<UserKey, { token: string; id: string }>,
) {
  for (const key of Object.keys(users) as UserKey[]) {
    const user = users[key];

    // Try logging in to delete if already exists
    const existingRes = await request(apiUrl)
      .post("/auth/login")
      .send({ email: user.auth.email, password: user.auth.password });

    if (existingRes.statusCode === 201) {
      await request(apiUrl)
        .delete("/auth/me")
        .auth(existingRes.body.token, { type: "bearer" })
        .expect(204);
    }

    await request(apiUrl).post("/users").send(user.auth).expect(201);

    const loginResponse = await request(apiUrl)
      .post("/auth/login")
      .send({
        email: user.auth.email,
        password: user.auth.password,
      })
      .expect(201);

    store[key].token = loginResponse.body.token;
    store[key].id = loginResponse.body.id;

    await request(apiUrl)
      .post("/auth/verify")
      .auth(store[key].token, { type: "bearer" })
      .query({ code: "dev_mode_override" })
      .expect(201);

    await request(apiUrl)
      .put("/users/me")
      .auth(store[key].token, { type: "bearer" })
      .send(user.update)
      .expect(200);
  }
}
