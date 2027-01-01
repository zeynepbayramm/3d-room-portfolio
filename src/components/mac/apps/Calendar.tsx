"use client";

import { useEffect, useRef, useState } from "react";
import { HOME_ZONE, longTime, MEETINGS, nextOpenDay, shortTime, takenTimes, timesOn, visitorZone } from "@/lib/meetings";
import Meeting, { type Draft } from "./Meeting";

const MONTH = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const FULL = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const DAY = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const monthOf = (d: Date, by = 0) => new Date(d.getFullYear(), d.getMonth() + by, 1);

/** The calendar opens on the first day with a real choice of times, not on a day with one left. */
const firstDay = (today: Date) => {
  let d = nextOpenDay(today);
  while (d && timesOn(d).length < 4) d = nextOpenDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1));
  return d ?? nextOpenDay(today) ?? today;
};

/** The month on one side, the open times of the chosen day on the other. Choosing a time leads to the request (Meeting.tsx). */
export default function Calendar({ today }: { today: Date }) {
  const [taken, setTaken] = useState<number[]>([]);
  const [day, setDay] = useState(() => firstDay(today));
  const [month, setMonth] = useState(() => monthOf(day));
  const [at, setAt] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  /** back from the request: the keyboard returns to the chosen time */
  const [back, setBack] = useState(false);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Draft>({ name: "", email: "", topic: "" });
  const list = useRef<HTMLElement>(null);
  const zone = visitorZone();

  useEffect(() => {
    void takenTimes().then(setTaken);
  }, []);
  // phones on their side show only part of the month
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(max-height: 430px)").matches) grid.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }, []);

  if (asking && at !== null)
    return (
      <Meeting
        at={at}
        draft={draft}
        onDraft={setDraft}
        onBack={(done) => {
          setAsking(false);
          setBack(true);
          if (done) setAt(null);
        }}
        onTaken={(now, why) => {
          setTaken(now);
          setNotice(why);
          setAt(null);
          setAsking(false);
        }}
      />
    );

  const lead = month.getDay(); // weeks start on Sunday
  const cells = Math.ceil((lead + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7) * 7;
  const last = new Date(today.getFullYear(), today.getMonth(), today.getDate() + MEETINGS.daysAhead);
  const times = timesOn(day, taken);
  // compared on the chosen day: clocks change with the season, and did differently in the past
  const noon = day.getTime() + 12 * 3_600_000;
  return (
    <div className="mac-cal mac-scroll">
      <section aria-label="Pick a day">
        <h3>Pick a day to meet</h3>
        <div className="mac-cal-nav">
          <button type="button" className="mac-button" aria-label="Previous month" disabled={month <= today} onClick={() => setMonth(monthOf(month, -1))}>‹</button>
          <strong aria-live="polite">{MONTH.format(month)}</strong>
          <button type="button" className="mac-button" aria-label="Next month" disabled={monthOf(month, 1) > last} onClick={() => setMonth(monthOf(month, 1))}>›</button>
        </div>
        <div ref={grid} className="mac-month">
          {DAYS.map((d) => <span key={d}>{d}</span>)}
          {Array.from({ length: cells }, (_, i) => {
            const d = new Date(month.getFullYear(), month.getMonth(), i - lead + 1);
            return (
              <button
                key={d.toDateString()}
                type="button"
                aria-label={FULL.format(d)}
                aria-current={same(d, today) ? "date" : undefined}
                aria-pressed={same(d, day)}
                disabled={!timesOn(d, taken).length}
                onClick={() => {
                  setDay(d);
                  setAt(null);
                  setNotice("");
                  // on small screens the times are below the month
                  requestAnimationFrame(() => list.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
                }}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </section>
      <section ref={list} aria-label="Pick a time">
        <h4 aria-live="polite">{DAY.format(day)}</h4>
        <p className="mac-soft">
          Pick a time. {MEETINGS.minutes} minutes, {shortTime(noon, zone) === shortTime(noon, HOME_ZONE) ? "Istanbul time" : `in your time (${zone.replace(/_/g, " ")})`}.
        </p>
        {notice && <p role="alert" className="mac-error">{notice}</p>}
        <div className="mac-times">
          {times.map((t) => (
            <button
              key={t}
              type="button"
              className="mac-button"
              aria-pressed={t === at}
              autoFocus={back && t === at}
              title={longTime(t, HOME_ZONE) + ", Istanbul time"}
              onClick={() => {
                setAt(t);
                setNotice("");
                setAsking(true);
              }}
            >
              {shortTime(t)}
            </button>
          ))}
        </div>
        {!times.length && <p>No open times left on this day.</p>}
      </section>
    </div>
  );
}
