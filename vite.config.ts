import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

/**
 * A plain single-page app: `vite build` writes static files to dist/, which
 * the Cloudflare Worker (worker/index.ts) serves. No server rendering.
 *
 * In development the Vite server stands in for the Worker: /api/* goes to
 * the NestJS API (API_URL, default http://localhost:4000) without the /api
 * prefix, exactly as the Worker forwards it in production.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiUrl = (env.API_URL || "http://localhost:4000").replace(/\/+$/, "");
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": path.resolve(import.meta.dirname, "src") },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        "/api": {
          target: apiUrl,
          rewrite: (p) => p.replace(/^\/api/, ""),
          // Keep the browser's Origin: the API checks it on writes (ADMIN_URL).
          changeOrigin: false,
        },
      },
    },
    preview: { port: 5173, strictPort: true },
  };
});
