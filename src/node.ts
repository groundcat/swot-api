import { serve } from "@hono/node-server";
import { createApp } from "./app";

const app = createApp();
serve({ fetch: (request) => app.fetch(request, process.env), port: Number(process.env.PORT ?? 3000) });
