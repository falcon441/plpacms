import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { sampleStore } from "../shared/sample-store";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss(), sampleStore()],
  resolve: { alias: { "@shared": at("../shared/src"), "@": at("./src") } },
  server: {
    port: 5174,
    strictPort: true,
    fs: { allow: [".."] },
  },
});
