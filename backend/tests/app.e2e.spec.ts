import * as request from "supertest";

const app = "http://localhost:3000/api";

var authToken = "";

describe("Users API", () => {
  it("GET /users should fail with no auth", async () => {
    await request(app).get("/users").expect("Content-Type", /json/).expect(401);
  });

  it("Login should work", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "Joanne_Carroll72@gmail.com", password: "123" }) // seed 42
      .expect(201); // 201 is nestjs default for post request, I supose it's making a token?

    expect(res.body).toHaveProperty("success", true);
    expect(res.body).toHaveProperty("token");
    expect(typeof res.body.token).toBe("string");

    authToken = res.body.token;
  });

  it("GEt /users/1 should return user object", async () => {
    const res = await request(app)
      .get("/users/1")
      .auth(authToken, { type: "bearer" })
      .expect(200);
  });
});
