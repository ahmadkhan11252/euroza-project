import "dotenv/config";
import { createApp } from "./app.js";
import { connectDatabase } from "./db.js";
import { seed } from "./seed.js";
import { User } from "./models/User.js";

if (!process.env.JWT_SECRET) {
  console.error("Set JWT_SECRET in server/.env before starting the API.");
  process.exit(1);
}

await connectDatabase();
if ((await User.countDocuments()) === 0 && process.env.SEED_PASSWORD) {
  await seed();
  console.log("Seeded the sample applicant and consultant.");
}

const port = Number(process.env.PORT || 8742);
createApp().listen(port, "0.0.0.0", () => {
  console.log(`Euroza API listening on ${port}`);
});
