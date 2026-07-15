import { serve } from "@hono/node-server";
import { readFile } from "node:fs/promises";
import { createApp } from "./app";

const app = createApp();
serve({ fetch: async (request) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/downloads/") && process.env.ALLOW_DATA_DOWNLOADS === "true") {
    const file = url.pathname === "/downloads/schools.txt" ? "schools.txt" : url.pathname === "/downloads/schools.json" ? "schools.json" : null;
    if (file) return new Response(await readFile(`public/${file}`), { headers: { "content-type": file.endsWith("json") ? "application/json" : "text/plain; charset=utf-8", "content-disposition": `attachment; filename=${file}` } });
  }
  return app.fetch(request, process.env);
}, port: Number(process.env.PORT ?? 3000) });
