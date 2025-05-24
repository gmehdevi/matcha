import { io, Socket } from "socket.io-client";

const app = "http://localhost:3000";

describe("Websocket communicaiton :", () => {
  let socket: Socket;

  beforeAll((done) => {
    socket = io(app);

    socket.on("connect", () => {
      console.log("Connected!");
      done();
    });
  });

  afterAll(() => {
    if (socket.connected) {
      socket.disconnect();
    }
  });

  describe("websocket connection", () => {
    it("should rescive hello world from hello", async () => {
      socket.emit("hello", (res: any) => {
        console.log("GOT ANSWER", res);
      });
    });
  });
});
