import * as request from "supertest";

const app = "http://localhost:3000";

describe("Test unauthenticated access for entire API", () => {
  let routes: { path: string; verb: string }[] = [];

  it.only("should list all api routes", async () => {
    const res = await request(app).get("/api").expect(200);
    expect(res.body).toHaveProperty("routes");
    expect(res.body.routes).toBeInstanceOf(Array);
    expect(res.body.routes.length).toBeGreaterThan(0);
    expect(res.body.routes[0]).toHaveProperty("verb");
    expect(res.body.routes[0]).toHaveProperty("path");
    routes = res.body.routes;
  });

  it.only("should block access to unauthenticated requests", async () => {
    let allRes: string[] = [];

    for (let route of routes) {
      const verb = route.verb.toLowerCase();
      const path = route.path.replace(":id", "42");
      const res = await (request(app) as any)[verb](path);
      allRes.push(`${verb} ${path} -> ${res.status} ${res.body.message}`);
      // allRes.push(`${verb} ${path} -> ${res.status} ${JSON.stringify(res.body, null, 2)}`);
    }
    expect(allRes).toMatchSnapshot();
  });
});
