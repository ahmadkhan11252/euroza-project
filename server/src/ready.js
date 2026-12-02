import { connectDatabase } from "./db.js";
import { installLandingStores } from "./landing-store.js";

let pending = null;

export function ensureReady() {
  if (!process.env.MONGO_URI || !String(process.env.MONGO_URI).trim()) {
    const error = new Error("MONGO_URI is not set.");
    error.code = "MONGO_UNSET";
    return Promise.reject(error);
  }
  if (!pending) {
    pending = connectDatabase()
      .then(() => installLandingStores())
      .catch((error) => {
        pending = null;
        throw error;
      });
  }
  return pending;
}

export function databaseMessage(error) {
  if (error?.code === "MONGO_UNSET") return "Add MONGO_URI in the Vercel project settings, then redeploy.";
  return "The office database could not be reached. In Atlas, allow access from anywhere, then try again.";
}
