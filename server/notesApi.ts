import { hasLink, parseDraft, type NoteDraft } from "../src/lib/noteRules";
import { DAY, HOUR, SESSION, allow, body, cookie, isHuman, isZeynep, json, mailZeynep, refuse, same, sign, visitor, type Database, type Env } from "./common";
import { decideMeeting, requestMeeting, reviewMeetings, takenTimes } from "./meetingsApi";

/**
 * Server side of the note board, and the list of addresses at the end. A note is saved as waiting, Zeynep gets a mail with its text,
 * and only a press of "Approve" on the approval page (/review) puts it on the board.
 * The link in the mail only opens that page: mail programs open links by themselves, so it decides nothing.
 */

/** [how many, within how long] */
const MAX = {
  notesPerVisitor: [4, HOUR],
  notesPerDay: [200, DAY],
  loginsPerVisitor: [8, HOUR / 4],
} as const;
const MAX_WAITING = 300;
const SHOWN = 60;
const MIN_PASSWORD = 12;

/* --------------------------------------------------------------- visitors */

type Row = { id: string; name: string; text: string; paper: string; at: number };
const FIELDS = "id, name, text, paper, created_at AS at";

async function board(db: Database) {
  const { results } = await db.prepare(`SELECT ${FIELDS} FROM notes WHERE approved_at IS NOT NULL ORDER BY approved_at DESC LIMIT ?1`).bind(SHOWN).all<Row>();
  return json(results.reverse(), 200, { "cache-control": "public, max-age=60" });
}

async function mail(id: string, note: NoteDraft, env: Env) {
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
  await mailZeynep(env, "A new note is waiting for your approval", text);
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
    if (route === "GET /api/meetings") return await takenTimes(env.DB);
    // anything missing closes the door instead of leaving it open
    if (!env.SITE_URL || (env.ADMIN_PASSWORD ?? "").length < MIN_PASSWORD) return refuse(503, "This is not ready yet.");
    if (route === "POST /api/notes" || route === "POST /api/meetings") {
      if (!env.TURNSTILE_SECRET || !env.RESEND_KEY || !env.MAIL_TO) return refuse(503, "This is not ready yet.");
      return await (route.endsWith("notes") ? leaveNote : requestMeeting)(request, env, later);
    }
    if (route === "POST /api/review/login") return await login(request, env);
    if (route === "POST /api/review/logout") return (await body(request, env)) ? json({ ok: true }, 200, cookie("", 0)) : refuse(400, "Could not log out.");
    if (route === "GET /api/review/notes" || route === "POST /api/review/notes") {
      if (!(await isZeynep(request, env))) return refuse(401, "Log in first.");
      return request.method === "GET" ? await review(env.DB) : await decide(request, env);
    }
    if (route === "GET /api/review/meetings" || route === "POST /api/review/meetings") {
      if (!(await isZeynep(request, env))) return refuse(401, "Log in first.");
      return request.method === "GET" ? await reviewMeetings(env.DB) : await decideMeeting(request, env);
    }
    return refuse(404, "There is no such address.");
  } catch (e) {
    console.error(route, e);
    return refuse(500, "Something went wrong. Please try again in a moment.");
  }
}
