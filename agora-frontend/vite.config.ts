import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { ServerResponse } from "node:http";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Where the Spring Boot backend runs during `npm run dev`.
  // Requests to /api and /uploads are proxied there, so no CORS setup is needed locally.
  const backendUrl = env.VITE_BACKEND_URL || "http://localhost:8081";

  const proxyOptions = {
    target: backendUrl,
    changeOrigin: true,
    // If the backend isn't running, answer with a clear message instead of an empty error
    configure: (proxy: { on: (event: "error", handler: (err: Error, req: unknown, res: unknown) => void) => void }) => {
      proxy.on("error", (_err, _req, res) => {
        const response = res as ServerResponse;
        if (typeof response?.writeHead !== "function" || response.headersSent) return;
        response.writeHead(502, { "Content-Type": "application/json" });
        response.end(
          JSON.stringify({
            status: 502,
            message: `Can't reach the Agora backend at ${backendUrl}. Start it with ".\\mvnw spring-boot:test-run" and try again.`,
          })
        );
      });
    },
  };

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/api": proxyOptions,
        "/uploads": proxyOptions,
      },
    },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
      pool: "vmThreads",
    },
  };
});
