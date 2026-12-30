"use client";

import { useState } from "react";
import { goTo, useRoomFocus } from "@/lib/roomFocus";
import css from "./MeetingNote.module.css";
import { openWhenThere } from "./mac/store";

/** Note in the opening view: leads to the calendar on the laptop, where visitors can ask for a meeting. */
export default function MeetingNote() {
  const { place, arrived } = useRoomFocus();
  const [gone, setGone] = useState(false);
  const shown = place === "main" && arrived;
  if (gone) return null;
  return (
    <aside className={`${css.note} ${shown ? css.shown : ""}`} aria-label="Meet with Zeynep">
      <i className={css.tape} aria-hidden="true" />
      <button
        type="button"
        className={`font-note ${css.paper}`}
        onClick={() => {
          openWhenThere("calendar");
          goTo("monitor");
        }}
      >
        <strong>Let’s talk!</strong>
        <span>
          Pick a day and time in <em>my calendar</em>
        </span>
      </button>
      <button type="button" className={css.close} aria-label="Put the note away" onClick={() => setGone(true)}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M1.5 1.8 10.4 10.3M10.2 1.6 1.7 10.4" />
        </svg>
      </button>
    </aside>
  );
}
