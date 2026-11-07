import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let memoryServer;

export function mongoDirectory() {
  return path.join(root, ".mongo");
}

export async function connectDatabase() {
  const configured = process.env.MONGO_URI && process.env.MONGO_URI.trim();
  if (configured) {
    await mongoose.connect(configured);
    return "configured";
  }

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
  return "local";
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}
