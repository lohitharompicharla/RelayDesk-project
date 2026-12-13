import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { env } from "../config/env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let memoryServer: { stop: () => Promise<unknown> } | null = null;

export async function connectDatabase(): Promise<{ mode: "atlas" | "memory" }> {
  if (env.mongodbUri && !env.useMemoryDb) {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 10000,
      dbName: "relaydesk",
    });
    console.log("[DB] Connected to MongoDB");
    return { mode: "atlas" };
  }

  // Local development / offline fallback using mongodb-memory-server
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const cacheDir = path.resolve(
    __dirname,
    "../../node_modules/.cache/mongodb-memory-server"
  );
  let systemBinary: string | undefined;
  if (fs.existsSync(cacheDir)) {
    const exe = fs
      .readdirSync(cacheDir)
      .find((f) => f.startsWith("mongod") && (f.endsWith(".exe") || !f.includes(".")));
    if (exe) {
      systemBinary = path.join(cacheDir, exe);
    }
  }

  const mongod = await MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  );
  memoryServer = mongod;
  const uri = mongod.getUri("relaydesk");
  await mongoose.connect(uri);
  console.log("[DB] Connected to local in-memory MongoDB (dev fallback)");
  return { mode: "memory" };
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
