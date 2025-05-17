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
    await request(app).get("/users").expect(401);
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
  const mockUser: CreateAccountDto = {
    email: "test@test.com",
    password: "123",
    firstName: "Alice",
    lastName: "Test",
  };

  const updateMockUser: UpdeteAuthUserDto = {
    newEmail: "alice@test.com",
    oldPassword: mockUser.password,
    newPassword: "abc",
  };

  it("should remove existing user if exists", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: mockUser.email, password: mockUser.password });

    if (res.statusCode == 201) {
      await request(app)
        .delete("/auth/me")
        .auth(res.body.token, { type: "bearer" })
        .expect(204);
    }

    const res2 = await request(app).post("/auth/login").send({
      email: updateMockUser.newEmail,
      password: updateMockUser.newPassword,
    });

    if (res2.statusCode == 201) {
      await request(app)
        .delete("/auth/me")
        .auth(res2.body.token, { type: "bearer" })
        .expect(204);
    }
  });

  it("should create a new user", async () => {
    await request(app).post("/users").send(mockUser).expect(201);
  });

  it("should login new user", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: mockUser.email, password: mockUser.password })
      .expect(201);
    expect(res.body).toHaveProperty("token");
    expect(typeof res.body.token).toBe("string");
  });

  it("should fetch and update user info", async () => {
    const token = (
      await request(app)
        .post("/auth/login")
        .send({ email: mockUser.email, password: mockUser.password })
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
        .send({ email: mockUser.email, password: mockUser.password })
        .expect(201)
    ).body.token;

    const res = await request(app)
      .put("/auth/me")
      .auth(token, { type: "bearer" })
      .send(updateMockUser);

    expect(res.body).toMatchSnapshot();
  });

  it("should fail changing email to existing one", async () => {
    // remake user with test@test.com as email
    await request(app).post("/users").send(mockUser).expect(201);

    const token = (
      await request(app)
        .post("/auth/login")
        .send({ email: mockUser.email, password: mockUser.password })
        .expect(201)
    ).body.token;

    const res = await request(app)
      .put("/auth/me")
      .auth(token, { type: "bearer" })
      .send({
        oldPassword: mockUser.password,
        newEmail: updateMockUser.newEmail,
      });

    expect(res.body).toMatchSnapshot();
  });

  it("should fail to make user with exsiting account", async () => {
    // remake user with test@test.com as email
    const res = await request(app).post("/users").send(mockUser);
    expect(res.body).toMatchSnapshot();
  });

  afterAll(async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: mockUser.email, password: mockUser.password });

    if (res.statusCode == 201) {
      await request(app)
        .delete("/auth/me")
        .auth(res.body.token, { type: "bearer" })
        .expect(204);
    }

    const res2 = await request(app).post("/auth/login").send({
      email: updateMockUser.newEmail,
      password: updateMockUser.newPassword,
    });

    if (res2.statusCode == 201) {
      await request(app)
        .delete("/auth/me")
        .auth(res2.body.token, { type: "bearer" })
        .expect(204);
    }
  });
});
