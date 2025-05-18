import * as request from "supertest";
import { users } from "./mockInteractionUsers";
import { RelationDto } from "../src/dto/user.dto";

const app = "http://localhost:3000/api";

describe("Users interaction testing API :", () => {
  type UserKey = keyof typeof users;
  const store: Record<UserKey, { token: string; id: string }> = {
    a: { token: "", id: "" },
    b: { token: "", id: "" },
    c: { token: "", id: "" },
    d: { token: "", id: "" },
    e: { token: "", id: "" },
    f: { token: "", id: "" },
  };

  const userMatchIgnore = {
    auth_user_id: expect.any(Number),
    last_connect: expect.any(String),
  };

  const parsRecs = (users: any[]) => users.map((u: any) => u.first_name);

  beforeAll(async () => {
    // Create all users
    for (const key of Object.keys(users) as UserKey[]) {
      const user = users[key];

      const existingRes = await request(app)
        .post("/auth/login")
        .send({ email: user.auth.email, password: user.auth.password });

      if (existingRes.statusCode == 201) {
        await request(app)
          .delete("/auth/me")
          .auth(existingRes.body.token, { type: "bearer" })
          .expect(204);
      }

      await request(app).post("/users").send(user.auth).expect(201);

      const loginResponse = await request(app)
        .post("/auth/login")
        .send({
          email: user.auth.email,
          password: user.auth.password,
        })
        .expect(201);

      store[key].token = loginResponse.body.token;
      store[key].id = loginResponse.body.id;

      await request(app)
        .put("/users/me")
        .auth(store[key].token, { type: "bearer" })
        .send(user.update)
        .expect(200);
    }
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
      expect(parsRecs(res.body)).toContain('Fanny');

      const res2 = await request(app)
        .get("/users/?relationToMe=liked")
        .auth(store.f.token, { type: "bearer" })
        .expect(200);
      expect(parsRecs(res2.body)).toContain('Bobby');
      expect(parsRecs(res2.body)).not.toContain('Alice');

      const res3 = await request(app)
        .get("/users/?relationToMe=unseen")
        .auth(store.b.token, {type: "bearer"})
        .expect(200);
      expect(parsRecs(res3.body)).not.toContain("Fanny");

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

    /*

  describe("User interactions", () => {
    it("should record when a user views another user's profile", async () => {
      // User A views User C
      const viewResponse = await request(app)
        .post(`/relations/${users.c.auth.id}`)
        .auth(tokens.a, { type: "bearer" })
        .send({ status: "viewed" })
        .expect(200);

      expect(viewResponse.body).toHaveProperty("success", true);

      // Optional: Verify the view was recorded in the database
      // This depends on having an endpoint to check interactions
    });

    it("should record when a user likes another user", async () => {
      // User A likes User C
      const likeResponse = await request(app)
        .post(`/relations/${users.c.auth.id}`)
        .auth(tokens.a, { type: "bearer" })
        .send({ status: "liked" })
        .expect(200);

      expect(likeResponse.body).toHaveProperty("success", true);
    });

    it("should create a match when two users like each other", async () => {
      // First, User A likes User D
      await request(app)
        .post(`/relations/${users.d.auth.id}`)
        .auth(tokens.a, { type: "bearer" })
        .send({ status: "liked" })
        .expect(200);

      // Then User D likes User A (creating a match)
      const matchResponse = await request(app)
        .post(`/relations/${users.a.auth.id}`)
        .auth(tokens.d, { type: "bearer" })
        .send({ status: "liked" })
        .expect(200);

      // The response should indicate a match was created
      expect(matchResponse.body).toHaveProperty("match", true);

      // Optional: Check that both users can see the match in their matches list
      // This depends on having an endpoint to check matches
    });
  });

  describe("Blocking and reporting", () => {
    it("should block a user", async () => {
      // User A blocks User C
      const blockResponse = await request(app)
        .post(`/blocked/${users.c.auth.id}`)
        .auth(tokens.a, { type: "bearer" })
        .send({ status: "blocked" })
        .expect(200);

      expect(blockResponse.body).toHaveProperty("success", true);

      // Verify User C no longer appears in User A's recommendations
      const recommendations = await request(app)
        .get("/recommended")
        .auth(tokens.a, { type: "bearer" })
        .expect(200);

      const userCFound = recommendations.body.some(
        (user) => user.id === users.c.auth.id,
      );
      expect(userCFound).toBe(false);
    });

    it("should report a user", async () => {
      // User B reports User D
      const reportResponse = await request(app)
        .post(`/blocked/${users.d.auth.id}`)
        .auth(tokens.b, { type: "bearer" })
        .send({ status: "reported" })
        .expect(200);

      expect(reportResponse.body).toHaveProperty("success", true);

      // Verify User D no longer appears in User B's recommendations
      const recommendations = await request(app)
        .get("/recommended")
        .auth(tokens.b, { type: "bearer" })
        .expect(200);

      const userDFound = recommendations.body.some(
        (user) => user.id === users.d.auth.id,
      );
      expect(userDFound).toBe(false);
    });
   
    */
  });
  // Optional: Clean up test data after all tests
  afterAll(async () => {
    // Delete all test users or reset the test database
    // This depends on your API implementation
  });
});
