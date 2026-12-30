import { bothTimes, isOpen, parseMeeting, MEETINGS, type Meeting, type MeetingDraft } from "../src/lib/meetingRules";
import { hasLink } from "../src/lib/noteRules";
import { DAY, HOUR, allow, body, isHuman, json, mailZeynep, refuse, visitor, type Database, type Env } from "./common";

/**
 * Meeting requests from the laptop's calendar. A request is saved as waiting and mailed to Zeynep, who accepts or
 * declines it on the review page and answers from their own mail program. The server never writes to visitors:
 * anyone could type someone else's address into the form.
 */

/** [how many, within how long] */
const MAX = { perVisitor: [3, DAY], perDay: [40, DAY] } as const;
const MAX_WAITING = 100;
/** requests are deleted this long after their date */
const KEEP = 30 * DAY;
/** someone may take a while to fill in the form */
const SLACK = HOUR;

const FIELDS = "id, name, email, topic, zone, at, status";

/** Only the bare times, for everyone. */
export async function takenTimes(db: Database) {
  const { results } = await db.prepare("SELECT at FROM meetings WHERE status = 'accepted' AND at > ?1").bind(Date.now()).all<{ at: number }>();
  return json(results.map((r) => r.at));
}

async function mail(id: string, m: MeetingDraft, env: Env) {
  const text = [
    `${m.name} would like to meet with you for ${MEETINGS.minutes} minutes:`,
    "",
    bothTimes(m.at, m.zone),
    "",
    ...m.topic.split("\n").map((l) => `    ${l}`),
    "",
    `Email: ${m.email}`,
    "",
    "Open your page to accept or decline:",
    `${new URL("/review", env.SITE_URL).href}#${id}`,
  ].join("\n");
  await mailZeynep(env, `Meeting request from ${m.name}`, text, m.email);
}

export async function requestMeeting(request: Request, env: Env, later: (p: Promise<unknown>) => void) {
  const data = await body(request, env);
  const m = parseMeeting(data);
  if (!m || hasLink(m.name)) return refuse(400, "Please check your name, email address and message.");
  const { DB } = env;
  const free = isOpen(m.at, Date.now() - SLACK) && !(await DB.prepare("SELECT 1 AS n FROM meetings WHERE status = 'accepted' AND at = ?1").bind(m.at).first());
  if (!free) return refuse(409, "This time is no longer free. Please pick another one.");
  if (!(await isHuman(data!.token, request, env))) return refuse(403, "The robot check is not finished. Wait a moment and try again.");

  await DB.prepare("DELETE FROM hits WHERE at < ?1").bind(Date.now() - DAY).run();
  await DB.prepare("DELETE FROM meetings WHERE at < ?1").bind(Date.now() - KEEP).run();
  if (!(await allow(DB, `meeting:${await visitor(request, env.ADMIN_PASSWORD!)}`, MAX.perVisitor))) return refuse(429, "You have sent several requests today. Please try again tomorrow.");
  if (!(await allow(DB, "meetings", MAX.perDay))) return refuse(429, "There are many requests today. Please try again tomorrow.");

  const id = crypto.randomUUID();
  const saved = await DB.prepare(
    "INSERT INTO meetings (id, name, email, topic, zone, at, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE (SELECT COUNT(*) FROM meetings WHERE status = 'waiting') < ?8",
  )
    .bind(id, m.name, m.email, m.topic, m.zone, m.at, Date.now(), MAX_WAITING)
    .run();
  if (!saved.meta.changes) return refuse(429, "There are many open requests right now. Please try again later.");
  // the visitor need not wait for the mail, and a failed mail does not lose the request
  later(mail(id, m, env).catch((e) => console.error("mail not sent", e)));
  return json({ ok: true }, 202);
}

export async function reviewMeetings(db: Database) {
  const { results } = await db.prepare(`SELECT ${FIELDS} FROM meetings ORDER BY at LIMIT 500`).all<Meeting>();
  return json(results);
}

export async function decideMeeting(request: Request, env: Env) {
  const data = await body(request, env);
  if (typeof data?.id !== "string") return refuse(400, "That did not work.");
  const { DB } = env;
  if (data.action === "accept") {
    // OR IGNORE: the table allows one accepted meeting per time
    await DB.prepare("UPDATE OR IGNORE meetings SET status = 'accepted' WHERE id = ?1").bind(data.id).run();
    const now = await DB.prepare("SELECT status FROM meetings WHERE id = ?1").bind(data.id).first<{ status: string }>();
    if (now && now.status !== "accepted") return refuse(409, "You already have a meeting at this time.");
  } else if (data.action === "decline") await DB.prepare("UPDATE meetings SET status = 'declined' WHERE id = ?1").bind(data.id).run();
  else if (data.action === "delete") await DB.prepare("DELETE FROM meetings WHERE id = ?1").bind(data.id).run();
  else return refuse(400, "That did not work.");
  return reviewMeetings(DB);
}
