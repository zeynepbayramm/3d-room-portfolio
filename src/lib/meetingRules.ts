/** When a meeting can be requested, and what a request may look like. Used by the calendar and again by the server (server/meetingsApi.ts). */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Change these to offer other times. Hours are Istanbul time; a request is never a booking until Zeynep accepts it. */
export const MEETINGS = {
  /** 0 = Sunday */
  weekdays: [1, 2, 3, 4, 5],
  /** first start and end of the last meeting */
  from: 10,
  until: 18,
  minutes: 30,
  /** earliest and latest day, counted from now */
  noticeHours: 24,
  daysAhead: 60,
};
export const HOME_ZONE = "Europe/Istanbul";
/** Istanbul has had no summer time since 2016 */
const HOME_OFFSET = 3 * HOUR;
const STEP = MEETINGS.minutes * MINUTE;

/** Whether a meeting can start at this moment (ms since 1970). */
export function isOpen(at: number, now = Date.now()) {
  if (!Number.isSafeInteger(at) || at % STEP) return false;
  if (at < now + MEETINGS.noticeHours * HOUR || at > now + MEETINGS.daysAhead * DAY) return false;
  const there = new Date(at + HOME_OFFSET);
  const time = there.getUTCHours() * HOUR + there.getUTCMinutes() * MINUTE;
  return MEETINGS.weekdays.includes(there.getUTCDay()) && time >= MEETINGS.from * HOUR && time + STEP <= MEETINGS.until * HOUR;
}

/** The open times on a day of the visitor's own calendar. */
export function timesOn(day: Date, taken: number[] = [], now = Date.now()) {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  const out: number[] = [];
  for (let at = Math.ceil(start / STEP) * STEP; at < end; at += STEP) if (isOpen(at, now) && !taken.includes(at)) out.push(at);
  return out;
}

/** The first day with an open time, from `day` on. */
export function nextOpenDay(day: Date, taken: number[] = [], now = Date.now()) {
  for (let i = 0; i <= MEETINGS.daysAhead + 1; i++) {
    const d = new Date(day.getFullYear(), day.getMonth(), day.getDate() + i);
    if (timesOn(d, taken, now).length) return d;
  }
  return null;
}

/** e.g. "Tuesday, January 5, 2027 at 3:00 PM" */
export const longTime = (at: number, timeZone?: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeStyle: "short", timeZone }).format(at);
export const shortTime = (at: number, timeZone?: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(at);
/** The same moment in Istanbul and, when it differs, for the visitor. */
export const bothTimes = (at: number, zone: string) => {
  const home = longTime(at, HOME_ZONE);
  const there = longTime(at, zone);
  return home === there ? `${home} (Istanbul time)` : `${home} (Istanbul time)\n${there} (${zone})`;
};

export type MeetingDraft = { name: string; email: string; topic: string; at: number; zone: string };
export type MeetingStatus = "waiting" | "accepted" | "declined";
export type Meeting = MeetingDraft & { id: string; status: MeetingStatus };

export const MEETING_LIMITS = { name: 60, email: 120, topic: 500 } as const;

export const isEmail = (s: string) => s.length <= MEETING_LIMITS.email && /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]{2,}$/.test(s);

/** Plain text only: no control or direction-changing characters. */
const plain = (s: string, max: number) => s.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n\u200d]/gu, "").trim().slice(0, max).replace(/[\ud800-\udbff]$/, "");

/** Tidies something of unknown origin; null when it is not a usable request. Whether the time is open is a separate question. */
export function parseMeeting(v: unknown): MeetingDraft | null {
  if (!v || typeof v !== "object") return null;
  const { name, email, topic, at, zone } = v as Record<string, unknown>;
  if (typeof name !== "string" || typeof email !== "string" || typeof topic !== "string" || typeof at !== "number" || typeof zone !== "string") return null;
  try {
    longTime(at, zone);
  } catch {
    return null;
  }
  const clean = { name: plain(name.replace(/\s+/g, " "), MEETING_LIMITS.name), email: email.trim(), topic: plain(topic, MEETING_LIMITS.topic), at, zone };
  return clean.name && clean.topic && isEmail(clean.email) ? clean : null;
}
