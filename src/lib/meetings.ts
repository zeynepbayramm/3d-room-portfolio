import { portfolio } from "@/content/portfolio";
import { bothTimes, longTime, HOME_ZONE, MEETINGS, type Meeting, type MeetingDraft } from "./meetingRules";

export * from "./meetingRules";

/** true when requests go to the site's server; otherwise the visitor sends the request from their own mail program. */
export const meetingsAreOnline = process.env.NEXT_PUBLIC_NOTES === "online";

export const visitorZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || HOME_ZONE;
export const zeynepMail = portfolio.contact.links.find((l) => l.kind === "email")?.value ?? "";

/** Message for the visitor when a request was refused. */
export class MeetingRefused extends Error {}

/** Times that already have a meeting. Without an answer every time stays open: Zeynep decides anyway. */
export async function takenTimes(): Promise<number[]> {
  if (!meetingsAreOnline) return [];
  try {
    const r = await fetch("/api/meetings");
    const v: unknown = r.ok ? await r.json() : [];
    return Array.isArray(v) ? v.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

export async function requestMeeting(draft: MeetingDraft, token: string) {
  const r = await fetch("/api/meetings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...draft, token }) });
  if (r.ok) return;
  const { error } = (await r.json().catch(() => ({}))) as { error?: string };
  throw error ? new MeetingRefused(error) : new Error("not sent");
}

const mailto = (to: string, subject: string, body: string) => `mailto:${encodeURIComponent(to).replace("%40", "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;

/** The request as a mail the visitor sends themselves. */
export function requestMail({ name, topic, at, zone }: Omit<MeetingDraft, "email">) {
  const text = `Hi Zeynep,\n\nI would like to meet with you for ${MEETINGS.minutes} minutes:\n${bothTimes(at, zone)}\n\nWhat I would like to talk about:\n${topic}\n\nBest,\n${name}`;
  return { text, href: mailto(zeynepMail, `Meeting request: ${longTime(at, HOME_ZONE)}`, text) };
}

/** Zeynep's answer, ready to read over and send from their own mail program. */
export function answerMail({ name, email, at, zone, status }: Meeting) {
  const body =
    status === "accepted"
      ? `Hi ${name},\n\nThank you for your request. I am happy to meet with you:\n${bothTimes(at, zone)}\n\nBest,\nZeynep`
      : `Hi ${name},\n\nThank you for your request. Unfortunately I cannot make this time:\n${bothTimes(at, zone)}\n\nWould another day work for you?\n\nBest,\nZeynep`;
  return mailto(email, status === "accepted" ? "Our meeting is confirmed" : "About your meeting request", body);
}

/** An accepted meeting as a calendar file. */
export function calendarFile({ id, name, email, topic, at }: Meeting) {
  const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, "");
  const text = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  // lines may hold 75 bytes; longer ones go on after a line break and a space
  const fold = (line: string) => {
    let out = "";
    let size = 0;
    for (const c of line) {
      const n = new TextEncoder().encode(c).length;
      if (size + n > 74) {
        out += "\r\n ";
        size = 1;
      }
      out += c;
      size += n;
    }
    return out;
  };
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Zeynep//Room portfolio//EN",
    "BEGIN:VEVENT",
    `UID:${id}@zeynep-room`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(at)}`,
    `DTEND:${stamp(at + MEETINGS.minutes * 60_000)}`,
    `SUMMARY:${text(`Meeting with ${name}`)}`,
    `DESCRIPTION:${text(`${topic}\n\n${email}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
