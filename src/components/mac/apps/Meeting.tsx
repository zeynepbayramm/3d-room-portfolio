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
  requestMail,
  requestMeeting,
  shortTime,
  takenTimes,
  visitorZone,
  zeynepMail,
} from "@/lib/meetings";

export type Draft = { name: string; email: string; topic: string };
type Props = {
  at: number;
  draft: Draft;
  onDraft: (d: Draft) => void;
  /** `done` after the request is written or sent */
  onBack: (done: boolean) => void;
  /** someone else got this time meanwhile */
  onTaken: (taken: number[], why: string) => void;
};

/** Asks Zeynep for a meeting at the chosen time. It stays a request until Zeynep accepts it. */
export default function Meeting({ at, draft, onDraft, onBack, onTaken }: Props) {
  const [token, setToken] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ at: number; text: string; href: string } | null>(null);
  const [copied, setCopied] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const zone = visitorZone();

  // keyboard and screen readers follow to the new view
  useEffect(() => top.current?.focus({ preventScroll: true }), [sent]);

  const set = (key: keyof Draft) => (e: { target: { value: string } }) => onDraft({ ...draft, [key]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const name = draft.name.trim();
    const topic = draft.topic.trim();
    const email = draft.email.trim();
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
      const why = x instanceof MeetingRefused ? x.message : "Your request could not be sent. Please try again in a moment.";
      const now = await takenTimes();
      if (now.includes(at)) return onTaken(now, why);
      setError(why);
      // a robot check works once
      setToken(null);
      setRound((n) => n + 1);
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
                  // browsers offer the clipboard on https and localhost only
                  (navigator.clipboard?.writeText(sent.text) ?? Promise.reject()).then(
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
          <button type="button" className="mac-button" onClick={() => onBack(true)}>Back to calendar</button>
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
        onBack(false);
      }}
    >
      <form className="mac-scroll mac-page mac-form" noValidate onSubmit={submit}>
        <div className="mac-when">
          <div>
            <h3 ref={top} tabIndex={-1}>{longTime(at, zone)}</h3>
            <p className="mac-soft">
              {MEETINGS.minutes} minutes with Zeynep
              {shortTime(at, zone) !== shortTime(at, HOME_ZONE) && `, ${longTime(at, HOME_ZONE)} in Istanbul`}
            </p>
          </div>
          <button type="button" className="mac-button" onClick={() => onBack(false)}>Change time</button>
        </div>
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
        {meetingsAreOnline && <p className="mac-soft">Zeynep uses your name and email only to answer this request. It is deleted 30 days after the date you picked.</p>}
        {meetingsAreOnline && <HumanCheck key={round} onToken={setToken} />}
        {error && <p role="alert" className="mac-error">{error}</p>}
        <button type="submit" className="mac-button is-main" disabled={busy}>
          {!meetingsAreOnline ? "Write the email" : busy ? "Sending…" : "Send request"}
        </button>
      </form>
    </div>
  );
}
