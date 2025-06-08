import { io, Socket } from "socket.io-client";
import { createAndLoginMockUsers, initMockUserStore } from "./setupMockUsers";

const app = "http://localhost:3000";

describe("Websocket communicaiton :", () => {
  let socket: Socket;
  const store = initMockUserStore();

  beforeAll(async () => {
    await createAndLoginMockUsers(store);
  }, 30000);

  describe("notification & chat messages", () => {
    beforeAll((done) => {
      socket = io(app, { auth: { token: store.a.token } });

      socket.on("connect", () => done());
    });

    afterAll(() => {
      if (socket.connected) {
        socket.disconnect();
      }
    });

    // Now all sockets need auth to work!
    // it("should rescive hello world from hello", async () => {
    //   const res = await new Promise((resolve) => {
    //     socket.emit("hello", (res: any) => resolve(res));
    //   });
    //   expect(res).toBe("Hello World!");
    // });

    // TODO, move this to somewhere that's apropriate for a relations & message test
    // this also tests the blocking, c's viewed notificaiton should not be visible, but the reported one yes
    it("should generate then get a list of notifications", async () => {
      await store.as("b").like("a").expect(201);
      await store.as("c").view("a").expect(201);
      await store.as("d").view("a").expect(201);
      await store.as("d").unlike("a").expect(201);
      await store.as("e").block("a").expect(201);
      await store.as("c").report("a").expect(201);
      const res = await store.as("a").get("/notifications").expect(200);
      const resParsed = res.body.map((m: any) => m.content);
      expect(resParsed).toMatchSnapshot();
    });

    it("should get notifications from socket", async () => {
      const res = await new Promise((resolve) => {
        socket.emit("notifications", (res: any) => resolve(res));
      });
      const resParsed = (res as any[]).map((m) => m.content);
      expect(resParsed).toMatchSnapshot();
    });

    it("should get conversations where there are new messages", async () => {
      await store.as("a").like("b").expect(201);
      await store.as("b").message("a", "Hello test").expect(201);
      await store.as("f").like("a").expect(201);
      await store.as("a").like("f").expect(201);
      await store.as("f").message("a", "Hello, Nice profile").expect(201);

      const res = await new Promise((resolve) => {
        socket.emit("conversations", (res: any) => resolve(res));
      });
      const resParsed = (res as any[]).map((m) => {
        const { sent_on, by_user_id, ...rest } = m;
        return rest;
      });
      expect(resParsed).toMatchSnapshot();
    });

    it("should get all notificaitons for interactions", async () => {
      const resA = await store.as("a").get("/notifications").expect(200);
      expect(
        resA.body.map((m: any) => m.sent_by + " " + m.content),
      ).toMatchSnapshot();
    });
  });

  describe("push notificaions via websocket", () => {
    let socket: Socket;

    const nm = jest.fn((m: any) => {});

    const messageIgnore = {
      by_user_id: expect.not.stringMatching("just be defined"),
      for_user_id: expect.any(Number),
      created_on: expect.any(String),
      message_id: expect.any(Number),
    };

    it("should connect to socket  as fanny", (done) => {
      socket = io(app, { auth: { token: store.f.token } });

      socket.on("connect", () => {
        console.log("Conneted to socket! as fanny");
        done();
      });
      socket.on("new_message", nm);
    });

    it("should push relevant new notifications for user", async () => {
      await store.as("b").like("f").expect(201);
      const res = await waitForSocketEvent(socket, "new_message");
      expect(res).toMatchSnapshot(messageIgnore);

      await store.as("c").unlike("f").expect(201);
      expect(await waitForSocketEvent(socket, "new_message")).toMatchSnapshot(
        messageIgnore,
      );

      await store.as("e").block("f").expect(201);
      expect(await waitForSocketEvent(socket, "new_message")).toMatchSnapshot(
        messageIgnore,
      );

      await store.as("f").like("b").expect(201);
      expect(await waitForSocketEvent(socket, "new_message")).toMatchSnapshot(
        messageIgnore,
      );

      await store.as("b").message("f", "Hello fanny");
      expect(await waitForSocketEvent(socket, "new_message")).toMatchSnapshot(
        messageIgnore,
      );
    });

    it("should disconnect", () => {
      console.log("DISCONNECTING FANNY");
      socket.disconnect();
    });
  });

  describe("test matches endpoint", () => {
    it("should get a list of matches", async () => {
      const res = await store.as("a").get("/matches").expect(200);
      expect(res.body.map((m: any) => m.first_name)).toMatchSnapshot();
    });

    it("should remove from matches when blocked", async () => {
      await store.as("e").like("d").expect(201);
      await store.as("d").like("e").expect(201);
      const res = await store.as("d").get("/matches").expect(200);
      expect(res.body[0].first_name).toBe("Ethan");
      await store.as("e").block("d").expect(201);
      const res2 = await store.as("d").get("/matches").expect(200);
      expect(res2.body).toEqual([]);
    });
  });

  describe("Chat messages", () => {
    it("should get chat messages from both sides", async () => {
      await store.as("c").like("b");
      await store.as("b").like("c");
      await store.as("c").message("b", "Hello, how are you?");
      await store.as("b").message("c", "I'm fine, and you?");

      const res = await store.as("a").get("/notifications/?kind=chat_message");

      expect(
        res.body.map((m: any) => `seen[${m.seen}] ${m.sent_by}: ${m.content}`),
      ).toMatchSnapshot();
    });
  });
});

const waitForSocketEvent = <T = any>(
  socket: Socket,
  event: string,
  timeout = 1000,
): Promise<T> => {
  return new Promise((resolve, reject) => {
    const t = setTimeout(
      () => reject(new Error(`Timeout waiting for ${event}`)),
      timeout,
    );
    socket.once(event, (data: T) => {
      clearTimeout(t);
      resolve(data);
    });
  });
};
