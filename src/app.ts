import { Hono } from "hono";
import { tree } from "./generated/swot-tree";
import { page } from "./page";

export type Env = { HCAPTCHA_SITEKEY?: string; HCAPTCHA_SECRET?: string; ALLOW_DATA_DOWNLOADS?: string; ASSETS?: { fetch(request: Request): Promise<Response> } };

type LookupRequest = { email?: unknown; hcaptchaToken?: unknown };
type Tree = Record<string, Tree | string[]>;
const namesKey = "_n_";
const stoplist = "_S_";
const abused = "_A_";

function lookup(domain: string) {
  const labels = domain.toLowerCase().split(".");
  for (let start = 0; start < labels.length; start++) {
    let node: Tree | string[] = tree as unknown as Tree;
    for (const label of labels.slice(start).reverse()) {
      if (Array.isArray(node) || !node[label]) break;
      node = node[label];
    }
    if (Array.isArray(node)) return node;
    if (node && Array.isArray(node[namesKey])) return node[namesKey] as string[];
  }
  return null;
}

async function verify(email: string) {
  const result = lookup(domainFromEmail(email));
  if (!result) return { valid: false, status: "invalid" as const };
  if (result.length === 1 && result[0] === stoplist) return { valid: false, status: "stoplist" as const };
  if (result.length === 1 && result[0] === abused) return { valid: false, status: "abused" as const };
  return { valid: true, status: "valid" as const };
}

async function school_name(email: string) {
  const result = lookup(domainFromEmail(email));
  return !result || (result.length === 1 && (result[0] === stoplist || result[0] === abused)) ? null : result;
}

async function school_name_primary(email: string) { return (await school_name(email))?.[0] ?? null; }

function domainFromEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  return at > 0 && at < normalized.length - 1 ? normalized.slice(at + 1) : "";
}

async function verifyCaptcha(token: string | undefined, siteKey: string | undefined, secret: string | undefined) {
  if (!siteKey || !secret) return true;
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  const response = await fetch("https://hcaptcha.com/siteverify", { method: "POST", body: form });
  if (!response.ok) return false;
  return Boolean((await response.json() as { success?: boolean }).success);
}

function api(app: Hono<{ Bindings: Env }>) {
  app.post("/api/:operation", async (c) => {
    const body = await c.req.json<LookupRequest>().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const token = typeof body.hcaptchaToken === "string" ? body.hcaptchaToken : undefined;
    if (!email) return c.json({ error: "A non-empty email is required." }, 400);
    if (!(await verifyCaptcha(token, c.env?.HCAPTCHA_SITEKEY, c.env?.HCAPTCHA_SECRET))) return c.json({ error: "hCaptcha verification failed." }, 403);

    const operation = c.req.param("operation");
    if (operation === "verify") return c.json(await verify(email));
    if (operation === "school-names") return c.json({ schoolNames: await school_name(email) });
    if (operation === "primary-school-name") return c.json({ schoolName: await school_name_primary(email) });
    if (operation === "lookup") {
      const [verification, schoolNames, primarySchoolName] = await Promise.all([verify(email), school_name(email), school_name_primary(email)]);
      return c.json({ verification, schoolNames, primarySchoolName });
    }
    return c.json({ error: "Unknown operation." }, 404);
  });
}

export function createApp() {
  const app = new Hono<{ Bindings: Env }>();
  app.get("/", (c) => c.html(page(c.env?.HCAPTCHA_SITEKEY, c.env?.ALLOW_DATA_DOWNLOADS === "true")));
  app.get("/health", (c) => c.json({ ok: true }));
  app.get("/downloads/:file", async (c) => {
    if (c.env?.ALLOW_DATA_DOWNLOADS !== "true" || !c.env.ASSETS) return c.notFound();
    return c.env.ASSETS.fetch(c.req.raw);
  });
  api(app);
  return app;
}
