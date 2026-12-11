import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// When VITE_API_URL is not set, the app runs against the built-in mock API,
// so the prototype can be demonstrated without the FastAPI backend.
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:8000", changeOrigin: true },
    },
  },
});
