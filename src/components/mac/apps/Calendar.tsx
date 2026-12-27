"use client";

import { useState } from "react";

const MONTH = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const FULL = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Calendar({ today }: { today: Date }) {
  const [picked, setPicked] = useState(today);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const lead = month.getDay(); // weeks start on Sunday
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  return (
    <div className="mac-main">
      <div className="mac-tools">
        <button type="button" className="mac-button" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
        <strong aria-live="polite">{MONTH.format(month)}</strong>
        <button type="button" className="mac-button" aria-label="Next month" onClick={() => move(1)}>›</button>
        <button type="button" className="mac-button" onClick={() => { setPicked(today); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); }}>Today</button>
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
      <p className="mac-soft mac-foot">{FULL.format(picked)}</p>
    </div>
  );
}
