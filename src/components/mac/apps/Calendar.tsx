"use client";

import { useState } from "react";
import { nextOpenDay } from "@/lib/meetings";
import Meeting, { type Draft } from "./Meeting";

const MONTH = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const FULL = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Calendar({ today }: { today: Date }) {
  const [picked, setPicked] = useState(today);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [meeting, setMeeting] = useState(false);
  /** back from the request: the keyboard returns to its button */
  const [back, setBack] = useState(false);
  const [draft, setDraft] = useState<Draft>({ name: "", email: "", topic: "" });
  const lead = month.getDay(); // weeks start on Sunday
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const show = (d: Date) => {
    setPicked(d);
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  /** the picked day, or the first one after it with an open time */
  const open = nextOpenDay(picked > today ? picked : today) ?? nextOpenDay(today);
  if (meeting) return <Meeting day={picked} onDay={show} draft={draft} onDraft={setDraft} onBack={() => { setMeeting(false); setBack(true); }} />;
  return (
    <div className="mac-main mac-calendar">
      <div className="mac-tools">
        <button type="button" className="mac-button" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
        <strong aria-live="polite">{MONTH.format(month)}</strong>
        <button type="button" className="mac-button" aria-label="Next month" onClick={() => move(1)}>›</button>
        <button type="button" className="mac-button" onClick={() => show(today)}>Today</button>
      </div>
      <div className="mac-month">
        {DAYS.map((d) => <span key={d}>{d}</span>)}
        {Array.from({ length: 42 }, (_, i) => {
          const d = new Date(month.getFullYear(), month.getMonth(), i - lead + 1);
          return (
            <button
              key={i}
              type="button"
              aria-label={FULL.format(d)}
              aria-current={same(d, today) ? "date" : undefined}
              aria-pressed={same(d, picked)}
              className={d.getMonth() === month.getMonth() ? "" : "is-other"}
              onClick={() => setPicked(d)}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
      <div className="mac-foot">
        <span className="mac-soft">{FULL.format(picked)}</span>
        {open && (
          <button
            type="button"
            className="mac-button is-main"
            autoFocus={back}
            onClick={() => {
              show(open);
              setMeeting(true);
            }}
          >
            Request a meeting
          </button>
        )}
      </div>
    </div>
  );
}
