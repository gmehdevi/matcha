import { Pool } from "pg";
import { faker } from "@faker-js/faker";

faker.seed(42);

console.log("⚠️ Must be run from backend container, use ./make.sh seed");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.POSTGRES_SUPERUSER,
  password: process.env.POSTGRES_SUPERUSER_PASSWORD,
  database: process.env.DB_NAME,
});

/**
 * @type {{id: number, email: string}[]};
 */
var users = [];

console.log("🤖 User interaction bot");

var targetEmail = undefined;
var targetId = undefined;

if (process.argv[2]) {
  targetEmail = process.argv[2];
  console.log("Targeting user:", targetEmail);
} else {
  console.error("Missing target users email");
  process.exit(42);
}

console.log("Connecting to database as:", process.env.POSTGRES_SUPERUSER);
const client = await pool.connect();

console.log("Fetching database users ...");
const res = await client.query(`SELECT id, email FROM auth_users`);

if (res.rowCount === 0) {
  console.error("no users fetched");
  exit(42);
} else {
  users = res.rows;
  console.log(`fetched ${res.rowCount} users`);
  const user = users.find((v) => v.email === targetEmail);
  if (typeof user === undefined) {
    console.error("Could not find email", targetId);
    process.exit(42);
  } else {
    targetId = user.id;
    console.log("Target user ID", targetId);
  }
}

console.log("Connecting to notification stream");

await client.query("LISTEN new_message");
client.on("notification", onNotification);

async function onNotification(msg) {
  if (msg.channel === "new_message") {
    /**
     * @type {{ for_user_id: number, by_user_id: number, content: string, kind: 'notification' | 'chat_message' | 'system_message' }}
     */
    const data = JSON.parse(msg.payload || "{}");
    // console.log("DATA", data);
    const { for_user_id, by_user_id, kind, content } = data;

    // console.log("notification", data);

    if (by_user_id !== targetId) {
      console.log("NOT active as selected user", content);
      return;
    }

    if (kind === "notification") {
      if (content.search("viewed")) {
        console.log("It's a viewed notification");
        const res = faker.number.int({ min: 0, max: 100 });
        as(for_user_id).like(targetId);
        if (res < 60) {
        }
      }
    }

    console.log("🚀 New message for user", for_user_id, content);
  }
}

console.log("⏳ Waiting for messages...");
await new Promise(() => {}); // never resolves

client.release();

function as(id) {
  const login = async () => {
    return request("POST", "auth/login", {
      email: getUser(id).email,
      password: "123",
    });
  };

  const run = async (func) => {
    try {
      return await func();
    } catch (e) {
      console.error("Error encountered", e.message);
    }
  };

  return {
    like: async (target) =>
      run(async () => {
        const res = await login();
        await request(
          "POST",
          `relations/${target}`,
          { status: "liked" },
          res.token,
        );
      }),
  };
}

function getUser(id) {
  const res = users.find((v) => v.id === id);
  if (res === undefined) {
    throw new Error(`User ${id} not found`);
  }
  return res;
}

async function request(method, path, body, token) {
  const res = await fetch("http://localhost:3000/api/" + path, {
    method: method,
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? "Bearer " + token : undefined,
    },
    body: JSON.stringify(body),
  });
  if (res.status === 201 || res.status === 200 || res.status === 202) {
    return res.json();
  }
  console.log("ERROR", res);
  throw new Error(`Error querying: ${path} ${res}`);
}
