import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const viteEnv = loadEnv(mode, process.cwd(), "VITE_");
  const apiUrl = process.env.VITE_API_URL || viteEnv.VITE_API_URL;

  if (process.env.VERCEL === "1" && mode === "production") {
    if (!apiUrl) {
      throw new Error("VITE_API_URL must point to the Render API on Vercel");
    }
    try {
      const parsedApiUrl = new URL(apiUrl);
      if (
        parsedApiUrl.protocol !== "https:" ||
        parsedApiUrl.hostname === "localhost" ||
        parsedApiUrl.hostname === "127.0.0.1" ||
        !parsedApiUrl.pathname.replace(/\/+$/, "").endsWith("/api")
      ) {
        throw new Error();
      }
    } catch {
      throw new Error("VITE_API_URL must be an absolute HTTPS production API URL on Vercel");
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: "http://localhost:4000",
          changeOrigin: true,
        },
        "/health": {
          target: "http://localhost:4000",
          changeOrigin: true,
        },
      },
    },
  };
});
