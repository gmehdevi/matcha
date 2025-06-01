// import { io, Socket } from "socket.io-client";
import { createAndLoginMockUsers, initMockUserStore } from "./setupMockUsers";

// const app = "http://localhost:3000";

describe("Websocket communicaiton :", () => {
  //   let socket: Socket;
  const store = initMockUserStore();

  beforeAll(async () => {
    await createAndLoginMockUsers(store);
  }, 30000);

  describe("relation updates", () => {
    it("should get all users", async () => {
      const res = await store.as("a").get("/users").expect(200);
      expect(stripUsers(res.body)).toMatchSnapshot();
    });
    it("should filter users that have been seen by the user", async () => {
      await store.as("a").like("b").expect(201);
      await store.as("a").view("c").expect(201);
      await store.as("a").unlike("d").expect(201);

      const liked = await store
        .as("a")
        .get("/users/?relationByMe=liked")
        .expect(200);
      expect(justNames(liked.body)).toEqual(["Bobby"]);

      const unliked = await store
        .as("a")
        .get("/users/?relationByMe=unliked")
        .expect(200);
      expect(justNames(unliked.body)).toEqual(["Dianna"]);

      const viewed = await store
        .as("a")
        .get("/users/?relationByMe=viewed")
        .expect(200);
      expect(justNames(viewed.body)).toEqual(["Bobby", "Clyve", "Dianna"]);

      const unseen = await store
        .as("a")
        .get("/users?relationByMe=unseen")
        .expect(200);
      expect(justNames(unseen.body)).toEqual(["Ethan", "Fanny"]);

      const undecided = await store
        .as("a")
        .get("/users?relationByMe=undecided")
        .expect(200);
      expect(justNames(undecided.body)).toEqual(["Clyve", "Ethan", "Fanny"]);
    });

    it("should not switch liked back to viewed", async () => {
      await store.as("a").view("b").expect(201);
      const liked = await store
        .as("a")
        .get("/users/?relationByMe=liked")
        .expect(200);
      expect(justNames(liked.body)).toEqual(["Bobby"]);
    });

    it("should filter based off relation to user", async () => {
      expect(
        justNames(
          (await store.as("a").get("/users/?relationToMe=liked").expect(200))
            .body,
        ),
      ).toEqual([]);
      expect(
        justNames(
          (await store.as("a").get("/users/?relationToMe=unliked").expect(200))
            .body,
        ),
      ).toEqual([]);
      expect(
        justNames(
          (await store.as("a").get("/users/?relationToMe=viewed").expect(200))
            .body,
        ),
      ).toEqual([]);
      expect(
        justNames(
          (await store.as("a").get("/users/?relationToMe=unseen").expect(200))
            .body,
        ),
      ).toMatchSnapshot();
      expect(
        justNames(
          (
            await store
              .as("a")
              .get("/users/?relationToMe=undecided")
              .expect(200)
          ).body,
        ),
      ).toMatchSnapshot();
    });
  });
});

const stripUsers = (users: any[]) =>
  users.map((u: any) => {
    const { auth_user_id, last_connect, ...rest } = u;
    return rest;
  });

const justNames = (users: any[]) =>
  users.map((u: any) => {
    const { first_name } = u;
    return first_name;
  });

// const waitForSocketEvent = <T = any>(
//   socket: Socket,
//   event: string,
//   timeout = 1000,
// ): Promise<T> => {
//   return new Promise((resolve, reject) => {
//     const t = setTimeout(
//       () => reject(new Error(`Timeout waiting for ${event}`)),
//       timeout,
//     );
//     socket.once(event, (data: T) => {
//       clearTimeout(t);
//       resolve(data);
//     });
//   });
// };
