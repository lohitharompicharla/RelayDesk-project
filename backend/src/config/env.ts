import dotenv from "dotenv";

dotenv.config();

const isProd = process.env.NODE_ENV === "production";
const requiredEnv = (name: string): string => {
  const value = process.env[name]?.trim();
  if (isProd && !value) {
    throw new Error(`${name} must be set in production`);
  }
  return value || "";
};

const mongodbUri = requiredEnv("MONGODB_URI");
const jwtSecret = requiredEnv("JWT_SECRET");
const mcpApiKey = requiredEnv("MCP_API_KEY");
const frontendUrl = requiredEnv("FRONTEND_URL");
const publicBackendUrl = requiredEnv("PUBLIC_BACKEND_URL");
const useMemoryDb = process.env.USE_MEMORY_DB?.trim().toLowerCase() === "true";

if (isProd && useMemoryDb) {
  throw new Error("USE_MEMORY_DB cannot be enabled in production");
}
if (!jwtSecret) {
  throw new Error("JWT_SECRET must be set");
}
if (!mcpApiKey) {
  throw new Error("MCP_API_KEY must be set");
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd,
  mongodbUri,
  useMemoryDb: useMemoryDb || (!mongodbUri && !isProd),
  jwtSecret,
  mcpApiKey,
  frontendUrl: frontendUrl || "http://localhost:5173",
  publicBackendUrl: publicBackendUrl || "http://localhost:4000",
};
