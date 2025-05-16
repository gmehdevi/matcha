import * as request from "supertest";
import { UpdateUserDto } from "../src/dto/user.dto";
import { CreateAccountDto, UpdeteAuthUserDto } from "../src/dto/auth.dto";

const app = "http://localhost:3000/api";

var authToken = "";

const userMatchIgnore = {
  auth_user_id: expect.any(Number),
  last_connect: expect.any(String),
};

describe("Users API", () => {
  it("GET /users should fail with no auth", async () => {
    await request(app).get("/users").expect("Content-Type", /json/).expect(401);
  });

  it("Login should work", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "Joanne_Carroll72@gmail.com", password: "123" }) // seed 42
      .expect(201); // 201 Created is nestjs default for post request, I supose it's making a token?

    expect(res.body).toHaveProperty("success", true);
    expect(res.body).toHaveProperty("token");
    expect(typeof res.body.token).toBe("string");

    authToken = res.body.token;
  });

  it("GET /auth/me should return a user object", async () => {
    const res = await request(app)
      .get("/auth/me")
      .auth(authToken, { type: "bearer" })
      .expect(200);
    expect(res.body).toMatchSnapshot(userMatchIgnore);
  });
});

describe("User CRUD actions", () => {
  const newUser: CreateAccountDto = {
    email: "test@test.com",
    password: "123",
    firstName: "Alice",
    lastName: "Test",
  };

  const updatedAuthUser: UpdeteAuthUserDto = {
    newEmail: "alice@test.com",
    oldPassword: newUser.password,
    newPassword: "abc",
  }

  it("should remove existing user if exists", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: newUser.email, password: newUser.password });

    if (res.statusCode == 201) {
      await request(app)
        .delete("/auth/me")
        .auth(res.body.token, { type: "bearer" })
        .expect(204);
    }

    const res2 = await request(app)
    .post("/auth/login")
    .send({ email: updatedAuthUser.newEmail, password: updatedAuthUser.newPassword });

  if (res2.statusCode == 201) {
    await request(app)
      .delete("/auth/me")
      .auth(res2.body.token, { type: "bearer" })
      .expect(204);
  }
  });

  it("should create a new user", async () => {
    await request(app).post("/users").send(newUser).expect(201);
  });

  it("should login new user", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: newUser.email, password: newUser.password })
      .expect(201);
    expect(res.body).toHaveProperty("token");
    expect(typeof res.body.token).toBe("string");
  });

  it("should fetch and update user info", async () => {
    const token = (
      await request(app)
        .post("/auth/login")
        .send({ email: newUser.email, password: newUser.password })
        .expect(201)
    ).body.token;

    const res = await request(app)
      .get("/auth/me")
      .auth(token, { type: "bearer" })
      .expect(200);

    expect(res.body).toMatchSnapshot(userMatchIgnore);

    const updateUser: UpdateUserDto = {
      profile: "https://picsum.photos/id/237/200/300",
      bio: "I just love testing stuff",
      interests: ["Food", "Sports"],
      pictures: ["https://picsum.photos/id/237/200/300"],
      gender: "female",
      preference: "female",
      birthday: new Date(1900, 1, 1),
      // location: { "x": 43.683331, "y": 7.202573 }, // TODO need to fix postgress type
    };

    const newRes = await request(app)
      .put("/users/me")
      .auth(token, { type: "bearer" })
      .send(updateUser)
      .expect(200);
    expect(newRes.body).toMatchSnapshot(userMatchIgnore);
  });

  it("should update user password", async () => {
    const token = (
      await request(app)
        .post("/auth/login")
        .send({ email: newUser.email, password: newUser.password })
        .expect(201)
    ).body.token;

    const res = await request(app)
      .put("/auth/me")
      .auth(token, { type: "bearer" })
      .send(updatedAuthUser)

    expect(res.body).toMatchSnapshot();

  });
});
