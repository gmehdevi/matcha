import { Client } from "pg";
import { faker } from "@faker-js/faker";

console.log("⚠️ Must be run from backend container, use ./make.sh seed");

console.log("host:", process.env.DB_HOST);
console.log("port:", Number(process.env.DB_PORT));
console.log("user:", process.env.POSTGRES_SUPERUSER);
console.log("password:", process.env.POSTGRES_SUPERUSER_PASSWORD);
console.log("database:", process.env.DB_NAME);

if (process.argv[2]) {
  const seed = Number(process.argv[2]);
  if (!isNaN(seed)) {
    console.log("🌱 Seed set to", seed);
    faker.seed(process.argv[0]);
  } else {
    console.error("Seed should be a number", process.argv[2]);
  }
}

const realClient = new Client({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.POSTGRES_SUPERUSER,
  password: process.env.POSTGRES_SUPERUSER_PASSWORD,
  database: process.env.DB_NAME,
});

// Mock client using for testing out faker generqtion params
const mockClient = {
  connect: async () => {},
  query: async (_, args) => {
    // console.log("Making user:", args);
    if (args.length > 2) {
      console.log(`${args[1]} ${args[3]} ${args[4]}`);
    }
    return { rows: [{ id: 42 }] };
  },
  end: async () => {},
};

const client = realClient;

async function seed() {
  try {
    await client.connect();
    console.log("Connected to DB");

    const genders = ["male", "female", "other"];

    for (let i = 0; i < 500; i++) {
      const password =
        "$2b$10$ZZwlqa5f7zJbftO7hr01eenLYfOTQsstDtnBumcPTtYAY4.y8BlHS";
      const gender = faker.helpers.shuffle(genders)[0];
      const firstName = faker.person.firstName(
        gender === "other" ? undefined : gender,
      );
      const lastName = faker.person.lastName();
      const email = faker.internet
        .email({ firstName, lastName })
        .toLocaleLowerCase();
      const preference = faker.helpers.shuffle(genders)[0];
      const lastConnect = faker.date.recent();
      // 42Nice : (43.683331, 7.202573)
      const latitude = faker.location.latitude({ max: 44, min: 42 });
      const longitude = faker.location.longitude({ max: 8, min: 6 });
      const bio = "TEST " + faker.person.bio();
      const birthday = faker.date.birthdate();
      const interests = [
        faker.food.vegetable(),
        faker.animal.type(),
        faker.book.genre(),
        faker.music.genre(),
      ];

      const profile = faker.image.personPortrait({
        sex: gender === "other" ? undefined : gender,
      });

      const pictures = Array.from(
        { length: faker.number.int({ min: 1, max: 4 }) },
        () => faker.image.urlPicsumPhotos(),
      );

      const authUserInsert = `
        INSERT INTO auth_users (email, password, verified)
        VALUES ($1, $2, true)
        RETURNING id
      `;

      var authUserId = 0;
      try {
        const authRes = await client.query(authUserInsert, [email, password]);
        authUserId = authRes.rows[0].id;
      } catch (e) {
        if (e.code == "23505") {
          console.warn(`Skipping existing user: ${email}`);
        } else {
          throw e;
        }
        continue;
      }

      const userInsert = `
        INSERT INTO users (auth_user_id, first_name, last_name, gender, preference, last_connect, location, bio, interests, profile, pictures, birthday)
        VALUES ($1, $2, $3, $4, $5, $6, point($7, $8), $9, $10, $11, $12, $13)
      `;

      await client.query(userInsert, [
        authUserId,
        firstName,
        lastName,
        gender,
        preference,
        lastConnect,
        longitude,
        latitude,
        bio,
        interests,
        profile,
        pictures,
        birthday,
      ]);

      console.log(`Created user: ${email}`);
    }

    console.log("✅ Seeding complete");
  } catch (error) {
    console.error("❌ Error seeding data:", error);
  } finally {
    await client.end();
  }
}

seed();
