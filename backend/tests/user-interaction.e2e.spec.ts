import * as request from "supertest";
import { RelationDto } from "../src/dto/user.dto";
import { createAndLoginMockUsers, initMockUserStore } from "./setupMockUsers";

const app = "http://localhost:3000/api";

describe("Users interaction testing API :", () => {
  const store = initMockUserStore();

  const userMatchIgnore = {
    auth_user_id: expect.any(Number),
    last_connect: expect.any(String),
  };

  const parsRecs = (users: any[]) => users.map((u: any) => u.first_name);

  beforeAll(async () => {
    await createAndLoginMockUsers(store);
  }, 30000);

  describe("GET users", () => {
    it("should filter users based off interests query", async () => {
      const res = await request(app)
        .get("/users/?interests=['InteractionTesting', 'Apples']")
        .auth(store.b.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res.body)).toMatchSnapshot();
    });

    it("should filter users based off age query", async () => {
      const res = await request(app)
        .get("/users/?interests=['InteractionTesting']&minAge=30&maxAge=40")
        .auth(store.e.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res.body)).toMatchSnapshot();
    });

    it("should filter users based off distance query", async () => {
      const res = await request(app)
        .get("/users/?interests=['InteractionTesting']&distance=100")
        .auth(store.a.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res.body)).toMatchSnapshot();
    });

    it("should order users based on fame & fame is calculated based off likes", async () => {
      await request(app)
        .post(`/relations/${store.f.id}`)
        .auth(store.b.token, { type: "bearer" })
        .send({ status: "liked" } as RelationDto)
        .expect(201);
      const res = await request(app)
        .get("/users/?interests=InteractionTesting")
        .auth(store.a.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res.body)).toMatchSnapshot();
    });

    it("should filter based on relation interaction", async () => {
      await request(app)
        .post(`/relations/${store.f.id}`)
        .auth(store.a.token, { type: "bearer" })
        .send({ status: "viewed" } as RelationDto)
        .expect(201);

      const res = await request(app)
        .get("/users/?relationByMe=viewed")
        .auth(store.a.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res.body)).toContain("Fanny");

      const res2 = await request(app)
        .get("/users/?relationToMe=liked")
        .auth(store.f.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res2.body)).toContain("Bobby");
      expect(parsRecs(res2.body)).not.toContain("Alice");

      const res3 = await request(app)
        .get("/users/?relationByMe=unseen")
        .auth(store.b.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res3.body)).not.toContain("Fanny");
    });

    it("should filter users based of genderPref & genderIdent", async () => {
      const res = await request(app)
        .get("/users/?genderPref=female")
        .auth(store.a.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res.body)).toContain("Bobby");
      expect(parsRecs(res.body)).toContain("Ethan");
      expect(parsRecs(res.body)).toContain("Fanny");

      const res2 = await request(app)
        .get("/users/?genderIdent=female")
        .auth(store.b.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res2.body)).toContain("Alice");
      expect(parsRecs(res2.body)).toContain("Fanny");
    });
  });

  describe("GET recommended", () => {
    it("should get user A data", async () => {
      const res = await request(app)
        .get("/auth/me")
        .auth(store.a.token, { type: "bearer" })
        .expect(200);
      expect(res.body).toMatchSnapshot(userMatchIgnore);
    });

    it("should recommend all interaction test users, except self", async () => {
      const userARecommendations = await request(app)
        .get("/recommended")
        .auth(store.a.token, { type: "bearer" });

      const parsed = parsRecs(userARecommendations.body);
      expect(parsed).toMatchSnapshot();
      expect(parsed).not.toContain("Alice");

      // TODO expand testing once the algo is developed
    });

    it("should remove users from both perspectived should A block B", async () => {
      await request(app)
        .post(`/blocked/${store.e.id}`)
        .auth(store.a.token, { type: "bearer" })
        .send({ status: "blocked" })
        .expect(201);

      const recA = await request(app)
        .get("/recommended")
        .auth(store.a.token, { type: "bearer" })
        .expect(200);

      expect(parsRecs(recA.body)).not.toContain("Ethan");

      const recB = await request(app)
        .get("/recommended")
        .auth(store.a.token, { type: "bearer" })
        .expect(200);

      expect(parsRecs(recB.body)).not.toContain("Alice");
    });
  });

  describe("User object's returned", () => {
    [
      { sortBy: "fame", def: "desc", prop: "fame_rating" },
      { sortBy: "matchScore", def: "desc", prop: "match_score" },
      { sortBy: "distance", def: "asc", prop: "distance_km" },
      { sortBy: "age", def: "asc", prop: "fame_rating" },
      { sortBy: "numTagsMatched", def: "desc", prop: "interest_score" },
    ].map(({ sortBy, def, prop }) => {
      it(`should sort by ${sortBy}`, async () => {
        const invertOrder = def === "desc" ? "asc" : "desc";

        const res = await request(app)
          .get(`/users/?sortBy=${sortBy}`)
          .auth(store.a.token, { type: "bearer" })
          .expect(200);
        const resList = parsRecs(res.body);
        expect(res.body[0][prop]).toBeDefined();

        expect(resList).toMatchSnapshot();

        const res2 = await request(app)
          .get(`/users/?sortBy=${sortBy}&order=${def}`)
          .auth(store.a.token, { type: "bearer" })
          .expect(200);
        expect(parsRecs(res2.body)).toEqual(resList);

        const res3 = await request(app)
          .get(`/users/?sortBy=${sortBy}&order=${invertOrder}`)
          .auth(store.a.token, { type: "bearer" })
          .expect(200);

        expect(parsRecs(res3.body).reverse()).toEqual(resList);
      });
    });
  });

  /////////// TESTING user likes and messages

  const parsMessages = (messages: any[]) =>
    messages.map((m: any) => {
      return {
        content: m.content,
        kind: m.kind,
        seen: m.seen,
      };
    });
  describe("/relations to generate notifications", () => {
    it("should get all message for Fanny", async () => {
      const res = await request(app)
        .get(`/notifications`)
        .auth(store.f.token, { type: "bearer" })
        .expect(200);
      expect(parsMessages(res.body)).toMatchSnapshot();
    });

    ["notification", "chat_message", "system_message"].map(async (m) => {
      it(`should get "${m}" notifications for Fanny`, async () => {
        const res = await request(app)
          .get(`/notifications/?kind=${m}`)
          .auth(store.f.token, { type: "bearer" })
          .expect(200);
        expect(parsMessages(res.body)).toMatchSnapshot();

        const res2 = await request(app)
          .get(`/notifications/?kind=${m}&seen=false`)
          .auth(store.f.token, { type: "bearer" })
          .expect(200);
        expect(parsMessages(res.body)).toEqual(parsMessages(res2.body));

        const res3 = await request(app)
          .get(`/notifications/?kind=${m}&seen=true`)
          .auth(store.f.token, { type: "bearer" })
          .expect(200);
        expect(res3.body.length).toBe(0);
      });
    });

    it("should set notifications as seen", async () => {
      const res = await request(app)
        .get(`/notifications/?seen=false`)
        .auth(store.f.token, { type: "bearer" })
        .expect(200);
      const ids = res.body.map((m: any) => m.message_id);
      await request(app)
        .put(`/notifications/viewed`)
        .send({ ids })
        .auth(store.f.token, { type: "bearer" })
        .expect(200);
      const res3 = await request(app)
        .get(`/notifications?seen=false`)
        .auth(store.f.token, { type: "bearer" })
        .expect(200);
      expect(res3.body.length).toBe(0);
      const res4 = await request(app)
        .get(`/notifications/?seen=true`)
        .auth(store.f.token, { type: "bearer" })
        .expect(200);
      expect(parsMessages(res4.body)).toMatchSnapshot();
    });

    it("should not show notifications from blocked users", async () => {
      await request(app)
        .post(`/relations/${store.a.id}`)
        .auth(store.d.token, { type: "bearer" })
        .send({ status: "liked" } as RelationDto)
        .expect(201);
      await request(app)
        .post(`/blocked/${store.d.id}`)
        .auth(store.a.token, { type: "bearer" })
        .send({ status: "blocked" })
        .expect(201);

      const res = await request(app)
        .get(`/notifications`)
        .auth(store.a.token, { type: "bearer" })
        .expect(200);
      expect(res.body.map((m: any) => m.by_user_id)).not.toContain(store.d.id);
    });

    it("should be the correct shape for a message", async () => {
      await request(app)
        .post(`/relations/${store.a.id}`)
        .auth(store.b.token, { type: "bearer" })
        .send({ status: "liked" } as RelationDto)
        .expect(201);
      const res = await request(app)
        .get(`/notifications`)
        .auth(store.a.token, { type: "bearer" })
        .expect(200);
      expect(res.body[0]).toMatchSnapshot({
        created_on: expect.any(String),
        for_user_id: expect.any(Number),
        by_user_id: expect.any(Number),
        message_id: expect.any(Number),
      });
      expect(res.body[0].for_user_id).toBe(store.a.id);
      expect(res.body[0].by_user_id).toBe(store.b.id);
    });

    it("should display a message for blocked", async () => {
      const res = await request(app)
        .get(`/notifications`)
        .auth(store.d.token, { type: "bearer" })
        .expect(200);
      expect(res.body[0]).toMatchSnapshot({
        created_on: expect.any(String),
        for_user_id: expect.any(Number),
        message_id: expect.any(Number),
      });
    });
  });

  describe("relations interaction", () => {
    it("should be able to change relation", async () => {
      await request(app)
        .post(`/relations/${store.b.id}`)
        .auth(store.f.token, { type: "bearer" })
        .send({ status: "viewed" } as RelationDto)
        .expect(201);
      await request(app)
        .post(`/relations/${store.b.id}`)
        .auth(store.f.token, { type: "bearer" })
        .send({ status: "viewed" } as RelationDto)
        .expect(201);
    });
  });

  describe("/chat to generate chat messages", () => {
    it("should send a chat message successfully", async () => {
      await store.as("a").like("b");
      await request(app)
        .post(`/chat`)
        .auth(store.a.token, { type: "bearer" })
        .send({ recipientId: store.b.id, message: "Hello from Alice to Bobby" })
        .expect(201);

      const res = await request(app)
        .get(`/notifications`)
        .auth(store.b.token, { type: "bearer" })
        .expect(200);
      expect(res.body[0].content).toEqual("Hello from Alice to Bobby");
      // TODO investigate why this message is getting though, it should be blocked by no match yet
    });

    it("should fetch chat messages for a spesific user", async () => {
      await store
        .as("b")
        .post("/chat")
        .send({
          recipientId: store.a.id,
          message: "Bobby says hello back to Alice",
        })
        .expect(201);
      await store.as("a").like("b");
      const res = await store
        .as("b")
        .get(`/notifications/?kind=chat_message&from=${store.a.id}`)
        .expect(200);
      expect(
        res.body.map((m: any) => {
          return {
            content: m.content,
            kind: m.kind,
            seen: m.seen,
            sent_by: m.sent_by,
          };
        }),
      ).toMatchSnapshot();
    });
  });

  afterAll(async () => {
    // maybe, will see
  });
});
