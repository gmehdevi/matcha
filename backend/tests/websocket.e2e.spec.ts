import { io, Socket } from "socket.io-client";
import { createAndLoginMockUsers, initMockUserStore } from "./setupMockUsers";

const app = "http://localhost:3000";

describe("Websocket communicaiton :", () => {
  let socket: Socket;
  const store = initMockUserStore();

  beforeAll(async () => {
    await createAndLoginMockUsers(store);
  }, 30000);

  afterAll(() => {
    if (socket.connected) {
      socket.disconnect();
    }
  });

  describe("notification & chat messages", () => {
    beforeAll((done) => {
      socket = io(app, { auth: { token: store.a.token } });

      socket.on("connect", () => done());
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
      const res = await store.as("a").get("/messages").expect(200);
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
      await store.as("f").message('a', "Hello, Nice profile").expect(201);

      const res = await new Promise((resolve) => {
        socket.emit("conversations", (res: any) => resolve(res));
      });
      const resParsed = (res as any[]).map((m) => {
        const { sent_on, by_user_id, ...rest } = m;
        return rest;
      });
      expect(resParsed).toMatchSnapshot();
    });
  });
});
