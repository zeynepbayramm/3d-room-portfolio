"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import HumanCheck from "@/components/HumanCheck";
import {
  HOME_ZONE,
  MEETING_LIMITS,
  MEETINGS,
  MeetingRefused,
  isEmail,
  longTime,
  meetingsAreOnline,
  nextOpenDay,
  requestMail,
  requestMeeting,
  shortTime,
  takenTimes,
  timesOn,
  visitorZone,
  zeynepMail,
} from "@/lib/meetings";

export type Draft = { name: string; email: string; topic: string };
type Props = { day: Date; onDay: (d: Date) => void; draft: Draft; onDraft: (d: Draft) => void; onBack: () => void };

const DAY = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
const beside = (d: Date, by: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + by);

/** Asks Zeynep for a meeting: a day, an open time and what it is about. It stays a request until Zeynep accepts it. */
export default function Meeting({ day, onDay, draft, onDraft, onBack }: Props) {
  const [taken, setTaken] = useState<number[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ at: number; text: string; href: string } | null>(null);
  const [copied, setCopied] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const zone = visitorZone();
  const times = timesOn(day, taken);
  const next = nextOpenDay(beside(day, 1), taken);
  const before = (() => {
    for (let i = 1; i <= MEETINGS.daysAhead && beside(day, 1 - i) > new Date(); i++) if (timesOn(beside(day, -i), taken).length) return beside(day, -i);
    return null;
  })();
  const away = at !== null && shortTime(at, zone) !== shortTime(at, HOME_ZONE);

  useEffect(() => {
    void takenTimes().then(setTaken);
  }, []);
  // keyboard and screen readers follow to the new view
  useEffect(() => top.current?.focus({ preventScroll: true }), [sent]);

  const go = (d: Date | null) => {
    if (!d) return;
    setAt(null);
    onDay(d);
  };
  const set = (key: keyof Draft) => (e: { target: { value: string } }) => onDraft({ ...draft, [key]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const name = draft.name.trim();
    const topic = draft.topic.trim();
    const email = draft.email.trim();
    if (at === null) return setError("Please pick a time.");
    if (!name || !topic) return setError("Please fill in your name and what you would like to talk about.");
    if (meetingsAreOnline && !isEmail(email)) return setError("Please check your email address.");
    setError("");
    const mail = requestMail({ name, topic, at, zone });
    if (!meetingsAreOnline) {
      setSent({ at, ...mail });
      window.location.href = mail.href;
      return;
    }
    if (!token) return setError("The robot check is not finished yet. Please wait a moment.");
    setBusy(true);
    try {
      await requestMeeting({ name, email, topic, at, zone }, token);
      onDraft({ ...draft, topic: "" });
      setSent({ at, ...mail });
    } catch (x) {
      setError(x instanceof MeetingRefused ? x.message : "Your request could not be sent. Please try again in a moment.");
      // a robot check works once, and the time may have been taken meanwhile
      setToken(null);
      setRound((n) => n + 1);
      const now = await takenTimes();
      setTaken(now);
      if (now.includes(at)) setAt(null);
    }
    setBusy(false);
  };

  if (sent)
    return (
      <div className="mac-scroll mac-page" role="region" aria-label="Your request">
        <h3 ref={top} tabIndex={-1}>{meetingsAreOnline ? "Request sent" : "Almost there"}</h3>
        <p className="mac-lead">{longTime(sent.at, zone)}</p>
        {meetingsAreOnline ? (
          <p>Zeynep will answer you by email. The meeting is set once Zeynep confirms it.</p>
        ) : (
          <>
            <p>Your request is written as an email. Press Send in your mail app, and Zeynep will reply to you there. The meeting is set once Zeynep confirms it.</p>
            <p>No mail app opened? Copy the text and send it to <strong className="mac-pick">{zeynepMail}</strong>.</p>
          </>
        )}
        <div className="mac-links">
          {!meetingsAreOnline && (
            <>
              <button
                type="button"
                className="mac-button is-main"
                onClick={() =>
                  navigator.clipboard.writeText(sent.text).then(
                    () => setCopied("Copied"),
                    () => setCopied("Please select the text below and copy it."),
                  )
                }
              >
                Copy text
              </button>
              <a className="mac-button" href={sent.href}>Open mail app</a>
            </>
          )}
          <button type="button" className="mac-button" onClick={onBack}>Back to calendar</button>
          <span role="status" className="mac-soft">{copied}</span>
        </div>
        {!meetingsAreOnline && <pre className="mac-card mac-letter">{sent.text}</pre>}
      </div>
    );

  return (
    <div
      className="mac-main"
      data-open="" // Desktop leaves Escape to this view
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation(); // back to the month instead of closing the window
        onBack();
      }}
    >
      <div className="mac-tools">
        <button type="button" className="mac-button" onClick={onBack}>‹ Calendar</button>
        <strong aria-live="polite">{DAY.format(day)}</strong>
        <button type="button" className="mac-button" aria-label="Previous open day" disabled={!before} onClick={() => go(before)}>‹</button>
        <button type="button" className="mac-button" aria-label="Next open day" disabled={!next} onClick={() => go(next)}>›</button>
      </div>
      <form className="mac-scroll mac-page mac-form" noValidate onSubmit={submit}>
        <h3 ref={top} tabIndex={-1}>Request a meeting</h3>
        <fieldset>
          <legend>
            {MEETINGS.minutes} minutes, {shortTime(0, zone) === shortTime(0, HOME_ZONE) ? "Istanbul time" : `in your time (${zone.replace(/_/g, " ")})`}
          </legend>
          {times.length ? (
            <div className="mac-times">
              {times.map((t) => (
                <button key={t} type="button" className="mac-button" aria-pressed={t === at} onClick={() => { setAt(t); setError(""); }}>
                  {shortTime(t)}
                </button>
              ))}
            </div>
          ) : (
            <p>No open times on this day.</p>
          )}
          {away && <p className="mac-soft">For Zeynep: {longTime(at, HOME_ZONE)} (Istanbul)</p>}
        </fieldset>
        <label>
          Your name
          <input value={draft.name} onChange={set("name")} maxLength={MEETING_LIMITS.name} autoComplete="name" required />
        </label>
        {meetingsAreOnline && (
          <label>
            Your email, for Zeynep&apos;s answer
            <input type="email" value={draft.email} onChange={set("email")} maxLength={MEETING_LIMITS.email} autoComplete="email" required />
          </label>
        )}
        <label>
          What would you like to talk about?
          <textarea rows={3} value={draft.topic} onChange={set("topic")} maxLength={MEETING_LIMITS.topic} required />
        </label>
        {meetingsAreOnline && <HumanCheck key={round} onToken={setToken} />}
        {error && <p role="alert" className="mac-error">{error}</p>}
        <button type="submit" className="mac-button is-main" disabled={busy}>
          {!meetingsAreOnline ? "Write the email" : busy ? "Sending…" : "Send request"}
        </button>
      </form>
    </div>
  );
}
