import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // devtools: {
  //   // Remove this `apply` property to enable devtools for build as well
  //   apply: "serve",
  // },
  base: command === "build" ? "/busiess-card/" : "/",
  plugins: [
    react(),
    cloudflare({
      viteEnvironment: {
        name: "worker",
      },
    }),
  ],
  server: {
    proxy: {
      "/api": {
        target: "https://business-card-api.muhammad-medhat.workers.dev",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  environments: {
    worker: {
      build: {
        sourcemap: true,
      },
    },
  },
}));
