import fs from "fs";
import path from "path";
import { setDefaultAutoSelectFamily } from "node:net";
import { fileURLToPath } from "url";
import mongoose from "mongoose";

setDefaultAutoSelectFamily(false);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let memoryServer;

export function mongoDirectory() {
  return path.join(root, ".mongo");
}

export async function connectDatabase() {
  const configured = process.env.MONGO_URI && process.env.MONGO_URI.trim();
  if (mongoose.connection.readyState === 1) return configured ? "configured" : "local";
  if (configured) {
    await mongoose.connect(configured, { family: 4 });
    logConnection("Atlas");
    return "configured";
  }

  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const dbPath = mongoDirectory();
  fs.mkdirSync(dbPath, { recursive: true });
  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: "euroza",
      dbPath,
      storageEngine: "wiredTiger",
      port: Number(process.env.MONGO_PORT || 27117)
    }
  });
  await mongoose.connect(memoryServer.getUri());
  logConnection("local folder server/.mongo");
  return "local";
}

function logConnection(where) {
  const { host, name, readyState } = mongoose.connection;
  console.log(`MongoDB connected (${where}): database "${name}" on ${host}, readyState ${readyState}`);
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}
