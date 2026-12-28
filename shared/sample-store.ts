import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

/**
 * Development only. The three apps run on three ports, and a browser keeps their storage apart,
 * so the made-up data is kept in one file that all three dev servers read and write.
 * Delete the file to start again. It goes away as a whole once the real backend is used.
 */
const FILE = fileURLToPath(new URL("../node_modules/.cache/plpa-sample.json", import.meta.url));

export const sampleStore = (): Plugin => ({
  name: "plpa-sample-store",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__sample", (req, res) => {
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      if (req.method === "PUT" && req.headers["content-type"] === "application/json") {
        const parts: Buffer[] = [];
        req.on("data", (part: Buffer) => parts.push(part));
        req.on("end", () => {
          mkdirSync(dirname(FILE), { recursive: true });
          writeFileSync(FILE, Buffer.concat(parts));
          res.end("{}");
        });
        return;
      }
      try { res.end(readFileSync(FILE)); } catch { res.end("null"); }
    });
  },
});
