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

  describe("websocket connection", () => {
    beforeAll((done) => {
      socket = io(app, { auth: { token: store.a.token } });

      socket.on("connect", () => {
        console.log("Connected!");
        done();
      });
    });

    it("should rescive hello world from hello", async () => {
      socket.emit("hello", (res: any) => {
        console.log("GOT ANSWER", res);
      });
    });

    it("should get a list of notifications", async () => {
      await store.as("b").like("a").expect(201);
      await store.as("c").view("a").expect(201);
      await store.as("d").view("a").expect(201);
      await store.as("d").unlike("a").expect(201);
    });
  });
});
