import { hasLink, parseDraft, type NoteDraft } from "../src/lib/noteRules";

/**
 * Server side of the note board. A note is saved as waiting, Zeynep gets a mail with its text,
 * and only a press of "Approve" on the approval page (/review) puts it on the board.
 * The link in the mail only opens that page: mail programs open links by themselves, so it decides nothing.
 */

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
  /** other addresses of the two services, for trying things out locally */
  MAIL_API?: string;
  TURNSTILE_API?: string;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** [how many, within how long] */
const MAX = {
  notesPerVisitor: [4, HOUR],
  notesPerDay: [200, DAY],
  mailsPerDay: [40, DAY],
  loginsPerVisitor: [8, HOUR / 4],
} as const;
const MAX_WAITING = 300;
const MAX_BODY = 4096;
const SHOWN = 60;
const SESSION = 30 * DAY;
const COOKIE = "__Host-review";
const MIN_PASSWORD = 12;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
const refuse = (status: number, error: string) => json({ error }, status);

/* ---------------------------------------------------------------- helpers */

const bytes = (s: string) => new TextEncoder().encode(s);

async function sign(secret: string, text: string) {
  const key = await crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares signatures of both, so the time taken says nothing about the right value. */
async function same(a: string, b: string) {
  const secret = crypto.randomUUID();
  return (await sign(secret, a)) === (await sign(secret, b));
}

/** The visitor's network address is kept only in scrambled form, and for a day at most. */
const visitor = async (request: Request, secret: string) => (await sign(secret, `ip:${request.headers.get("cf-connecting-ip") ?? "?"}`)).slice(0, 32);

/** Counts one request; false when there were too many already. One statement, so requests at the same moment cannot slip through. */
async function allow(db: Database, key: string, [limit, span]: readonly [number, number]) {
  const now = Date.now();
  const r = await db
    .prepare("INSERT INTO hits (key, at) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM hits WHERE key = ?1 AND at > ?3) < ?4")
    .bind(key, now, now - span, limit)
    .run();
  return r.meta.changes > 0;
}

/** Body of a request sent by our own pages, or null. */
async function body(request: Request, env: Env): Promise<Record<string, unknown> | null> {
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

/* --------------------------------------------------------------- visitors */

type Row = { id: string; name: string; text: string; paper: string; at: number };
const FIELDS = "id, name, text, paper, created_at AS at";

async function board(db: Database) {
  const { results } = await db.prepare(`SELECT ${FIELDS} FROM notes WHERE approved_at IS NOT NULL ORDER BY approved_at DESC LIMIT ?1`).bind(SHOWN).all<Row>();
  return json(results.reverse(), 200, { "cache-control": "public, max-age=60" });
}

async function isHuman(token: unknown, request: Request, env: Env) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET!, response: token });
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) form.set("remoteip", ip);
  try {
    const r = await fetch(env.TURNSTILE_API ?? "https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

async function mail(id: string, note: NoteDraft, env: Env) {
  if (!(await allow(env.DB, "mail", MAX.mailsPerDay))) return; // the page still lists the note
  const text = [
    `${note.name || "A visitor"} left a note on your board:`,
    "",
    ...note.text.split("\n").map((l) => `    ${l}`),
    "",
    "Open your page to approve or delete it:",
    `${new URL("/review", env.SITE_URL).href}#${id}`,
    "",
    "Nobody sees this note until you approve it.",
  ].join("\n");
  const r = await fetch(env.MAIL_API ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM ?? "Note board <onboarding@resend.dev>", to: [env.MAIL_TO], subject: "A new note is waiting for your approval", text }),
  });
  if (!r.ok) console.error("mail not sent", r.status);
}

async function leaveNote(request: Request, env: Env, later: (p: Promise<unknown>) => void) {
  const data = await body(request, env);
  const note = parseDraft(data);
  if (!note) return refuse(400, "Your note could not be sent. Refresh the page and try again.");
  if (hasLink(`${note.name}\n${note.text}`)) return refuse(422, "Notes cannot contain web addresses. Remove the address and try again.");
  if (!(await isHuman(data!.token, request, env))) return refuse(403, "The robot check is not finished. Wait a moment and try again.");

  const { DB } = env;
  await DB.prepare("DELETE FROM hits WHERE at < ?1").bind(Date.now() - DAY).run();
  if (!(await allow(DB, `note:${await visitor(request, env.ADMIN_PASSWORD!)}`, MAX.notesPerVisitor))) return refuse(429, "You have left many notes in a short time. Try again in an hour.");
  if (!(await allow(DB, "notes", MAX.notesPerDay))) return refuse(429, "The board is very busy today. Try again tomorrow.");

  const id = crypto.randomUUID();
  const saved = await DB.prepare(
    "INSERT INTO notes (id, name, text, paper, created_at) SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COUNT(*) FROM notes WHERE approved_at IS NULL) < ?6",
  )
    .bind(id, note.name, note.text, note.paper, Date.now(), MAX_WAITING)
    .run();
  if (!saved.meta.changes) return refuse(429, "The board is very full right now. Try again later.");
  // the visitor need not wait for the mail, and a failed mail does not lose the note
  later(mail(id, note, env).catch((e) => console.error("mail not sent", e)));
  return json({ ok: true }, 202);
}

/* ----------------------------------------------------------------- Zeynep */

const cookie = (value: string, seconds: number) => ({ "set-cookie": `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict` });

/** The session is a signed end date; a new password ends all sessions. */
async function isZeynep(request: Request, env: Env) {
  const value = request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [until, mark] = value?.split(".") ?? [];
  return !!until && !!mark && Number(until) > Date.now() && (await same(mark, await sign(env.ADMIN_PASSWORD!, `session:${until}`)));
}

async function login(request: Request, env: Env) {
  const data = await body(request, env);
  if (typeof data?.password !== "string") return refuse(400, "Could not log in.");
  if (!(await allow(env.DB, `login:${await visitor(request, env.ADMIN_PASSWORD!)}`, MAX.loginsPerVisitor))) return refuse(429, "Too many attempts. Try again in 15 minutes.");
  if (!(await same(data.password, env.ADMIN_PASSWORD!))) return refuse(401, "Wrong password.");
  const until = String(Date.now() + SESSION);
  return json({ ok: true }, 200, cookie(`${until}.${await sign(env.ADMIN_PASSWORD!, `session:${until}`)}`, SESSION / 1000));
}

async function review(db: Database) {
  const list = async (where: string) => (await db.prepare(`SELECT ${FIELDS} FROM notes WHERE ${where} LIMIT 500`).all<Row>()).results;
  return json({ waiting: await list("approved_at IS NULL ORDER BY created_at"), approved: await list("approved_at IS NOT NULL ORDER BY approved_at DESC") });
}

async function decide(request: Request, env: Env) {
  const data = await body(request, env);
  if (typeof data?.id !== "string") return refuse(400, "That did not work.");
  if (data.action === "approve") await env.DB.prepare("UPDATE notes SET approved_at = ?2 WHERE id = ?1 AND approved_at IS NULL").bind(data.id, Date.now()).run();
  else if (data.action === "delete") await env.DB.prepare("DELETE FROM notes WHERE id = ?1").bind(data.id).run();
  else return refuse(400, "That did not work.");
  return review(env.DB);
}

/* ----------------------------------------------------------------- routes */

export async function handle(request: Request, env: Env, later: (p: Promise<unknown>) => void): Promise<Response> {
  const route = `${request.method} ${new URL(request.url).pathname.replace(/\/$/, "")}`;
  try {
    if (route === "GET /api/notes") return await board(env.DB);
    // anything missing closes the door instead of leaving it open
    if (!env.SITE_URL || (env.ADMIN_PASSWORD ?? "").length < MIN_PASSWORD) return refuse(503, "The note board is not ready yet.");
    if (route === "POST /api/notes") {
      if (!env.TURNSTILE_SECRET || !env.RESEND_KEY || !env.MAIL_TO) return refuse(503, "The note board is not ready yet.");
      return await leaveNote(request, env, later);
    }
    if (route === "POST /api/review/login") return await login(request, env);
    if (route === "POST /api/review/logout") return (await body(request, env)) ? json({ ok: true }, 200, cookie("", 0)) : refuse(400, "Could not log out.");
    if (route === "GET /api/review/notes" || route === "POST /api/review/notes") {
      if (!(await isZeynep(request, env))) return refuse(401, "Log in first.");
      return request.method === "GET" ? await review(env.DB) : await decide(request, env);
    }
    return refuse(404, "There is no such address.");
  } catch (e) {
    console.error(route, e);
    return refuse(500, "Something went wrong. Please try again in a moment.");
  }
}
