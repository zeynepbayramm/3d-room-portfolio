/** What every part of the server needs: answers, limits, the robot check, mail and Zeynep's session. */

type Statement = {
  bind: (...values: (string | number | null)[]) => Statement;
  run: () => Promise<{ meta: { changes: number } }>;
  first: <T>() => Promise<T | null>;
  all: <T>() => Promise<{ results: T[] }>;
};
/** the part of Cloudflare D1 used here */
export type Database = { prepare: (sql: string) => Statement };

export type Env = {
  DB: Database;
  /** address of the site, e.g. https://example.pages.dev */
  SITE_URL?: string;
  /** secrets: set them at the host, never in the code */
  ADMIN_PASSWORD?: string;
  TURNSTILE_SECRET?: string;
  RESEND_KEY?: string;
  MAIL_TO?: string;
  /** sender on an own domain; without one Resend's shared address reaches the owner of the Resend account only */
  MAIL_FROM?: string;
  /** secret shared with the relay on the public address (src/app/api/); only it may say who the visitor is */
  RELAY_KEY?: string;
  /** other addresses of the two services, for trying things out locally */
  MAIL_API?: string;
  TURNSTILE_API?: string;
};

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
const MAX_BODY = 4096;
export const SESSION = 30 * DAY;
const MAILS_PER_DAY = [40, DAY] as const;
const COOKIE = "__Host-review";

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
export const refuse = (status: number, error: string) => json({ error }, status);

const bytes = (s: string) => new TextEncoder().encode(s);

export async function sign(secret: string, text: string) {
  const key = await crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares signatures of both, so the time taken says nothing about the right value. */
export async function same(a: string, b: string) {
  const secret = crypto.randomUUID();
  return (await sign(secret, a)) === (await sign(secret, b));
}

/** The visitor's network address. Requests from the public address arrive through the relay, which proves itself with the shared secret. */
async function addressOf(request: Request, env: Env) {
  const key = request.headers.get("x-relay-key");
  if (key && env.RELAY_KEY && (await same(key, env.RELAY_KEY))) return request.headers.get("x-relay-visitor");
  return request.headers.get("cf-connecting-ip");
}

/** The visitor's network address is kept only in scrambled form, and for a day at most. */
export const visitor = async (request: Request, env: Env) => (await sign(env.ADMIN_PASSWORD!, `ip:${(await addressOf(request, env)) ?? "?"}`)).slice(0, 32);

/** Counts one request; false when there were too many already. One statement, so requests at the same moment cannot slip through. */
export async function allow(db: Database, key: string, [limit, span]: readonly [number, number]) {
  const now = Date.now();
  const r = await db
    .prepare("INSERT INTO hits (key, at) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM hits WHERE key = ?1 AND at > ?3) < ?4")
    .bind(key, now, now - span, limit)
    .run();
  return r.meta.changes > 0;
}

/** Body of a request sent by our own pages, or null. */
export async function body(request: Request, env: Env): Promise<Record<string, unknown> | null> {
  if (request.headers.get("origin") !== new URL(env.SITE_URL!).origin) return null;
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return null;
  const raw = await request.text();
  if (raw.length > MAX_BODY) return null;
  try {
    const v: unknown = JSON.parse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function isHuman(token: unknown, request: Request, env: Env) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET!, response: token });
  const ip = await addressOf(request, env);
  if (ip) form.set("remoteip", ip);
  try {
    const r = await fetch(env.TURNSTILE_API ?? "https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

/** Sends Zeynep a mail; `replyTo` lets them answer the visitor directly. */
export async function mailZeynep(env: Env, subject: string, text: string, replyTo?: string) {
  if (!(await allow(env.DB, "mail", MAILS_PER_DAY))) return; // the review page still lists everything
  const r = await fetch(env.MAIL_API ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM ?? "Your room <onboarding@resend.dev>", to: [env.MAIL_TO], subject, text, reply_to: replyTo }),
  });
  if (!r.ok) console.error("mail not sent", r.status);
}

export const cookie = (value: string, seconds: number) => ({ "set-cookie": `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict` });

/** The session is a signed end date; a new password ends all sessions. */
export async function isZeynep(request: Request, env: Env) {
  const value = request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [until, mark] = value?.split(".") ?? [];
  return !!until && !!mark && Number(until) > Date.now() && (await same(mark, await sign(env.ADMIN_PASSWORD!, `session:${until}`)));
}
