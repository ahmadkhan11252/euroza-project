import "dotenv/config";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { createApp } from "./app.js";
import { connectDatabase } from "./db.js";
import { installLandingStores } from "./landing-store.js";
import { warnIfMailUnset } from "../../lib/mail.js";
import { seed } from "./seed.js";
import { User } from "./models/User.js";

try {
  loadEnvFile(path.resolve(process.cwd(), "../.env"));
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

if (!process.env.JWT_SECRET) {
  console.error("Set JWT_SECRET in server/.env before starting the API.");
  process.exit(1);
}

try {
  await connectDatabase();
  await installLandingStores();
  warnIfMailUnset();
} catch (error) {
  const message = String(error?.message || error);
  console.error("MongoDB connection failed.");
  if (/whitelist|alert internal error|ServerSelection/i.test(message)) {
    console.error("Atlas refused this computer during the TLS handshake. In Atlas, open Network Access, add this network's public IP to the IP Access List, then start the API again.");
  } else {
    console.error(message);
  }
  process.exit(1);
}
if ((await User.countDocuments()) === 0 && process.env.SEED_PASSWORD) {
  await seed();
  console.log("Seeded the sample applicant and consultant.");
}

const port = Number(process.env.PORT || 8742);
createApp().listen(port, "0.0.0.0", () => {
  console.log(`Euroza API listening on ${port}`);
});
