"use client";

import { portfolio } from "@/content/portfolio";
import Todo from "../Todo";

const { title, items } = portfolio.experience;

/** Work experience as a timeline, newest first. */
export default function Experience() {
  return (
    <div className="mac-scroll mac-page" tabIndex={0} role="region" aria-label={title}>
      <h3>{title}</h3>
      <ol className="mac-timeline">
        {items.map((e, i) => (
          <li key={i}>
            {e.period && <small><Todo>{e.period}</Todo></small>}
            <h4><Todo>{e.role}</Todo></h4>
            <p className="mac-soft"><Todo>{[e.company, e.place].filter(Boolean).join("  ·  ")}</Todo></p>
            {e.points.some(Boolean) && <ul className="mac-points">{e.points.filter(Boolean).map((p, k) => <li key={k}><Todo>{p}</Todo></li>)}</ul>}
            {e.tech.some(Boolean) && <ul className="mac-chips">{e.tech.filter(Boolean).map((t, k) => <li key={k}><Todo>{t}</Todo></li>)}</ul>}
          </li>
        ))}
      </ol>
    </div>
  );
}
