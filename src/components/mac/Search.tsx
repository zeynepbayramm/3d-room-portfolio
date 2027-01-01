"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { portfolio } from "@/content/portfolio";
import type { AboutTab } from "./apps/About";
import { plain } from "./apps/Terminal";
import { APPS, appIcon, folderIcon, type AppId } from "./icons";
import Todo from "./Todo";

type Props = { today: Date; openApp: (id: AppId) => void; openProject: (i: number) => void; openAbout: (tab: AboutTab) => void; onClose: () => void };

/** Finds apps, projects, work experience and achievements by name or technology. */
export default function Search({ today, openApp, openProject, openAbout, onClose }: Props) {
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  const q = plain(text);
  const found = [
    ...APPS.map((a) => ({ name: a.name, words: a.name, icon: appIcon(a.id, today), run: () => openApp(a.id) })),
    ...portfolio.experience.items.map((e) => ({ name: [e.company, e.role].filter(Boolean).join(", "), words: [e.role, e.company, e.place, ...e.tech].join(" "), icon: appIcon("experience", today), run: () => openApp("experience") })),
    ...portfolio.achievements.items.map((n) => ({ name: n.title, words: `${n.title} ${n.text}`, icon: appIcon("about", today), run: () => openAbout("education") })),
    ...portfolio.projects.items.map((p, i) => ({ name: p.name, words: [p.name, p.summary, ...p.tech, ...(p.features ?? [])].join(" "), icon: folderIcon(i), run: () => openProject(i) })),
  ]
    .filter((r) => q && plain(r.words).includes(q))
    .slice(0, 8);
  const pick = Math.min(at, found.length - 1);
  const go = (i: number) => {
    onClose();
    found[i]?.run();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (found.length) setAt((pick + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length);
    } else if (e.key === "Enter" && found.length && e.target === input.current) {
      e.preventDefault();
      go(pick);
    }
    if (e.key !== "Escape") e.stopPropagation();
  };
  return (
    <div className="mac-search" role="dialog" aria-label="Search" onKeyDown={onKey}>
      <input ref={input} type="text" value={text} placeholder="Search apps, projects or internships" aria-label="Search apps, projects or internships" onChange={(e) => { setText(e.target.value); setAt(0); }} />
      {q && (
        <ul>
          {found.map((r, i) => (
            <li key={r.icon + r.name}>
              <button type="button" className={i === pick ? "is-picked" : ""} onClick={() => go(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.icon} alt="" />
                <span><Todo>{r.name}</Todo></span>
              </button>
            </li>
          ))}
          {!found.length && <li className="mac-soft">No results</li>}
        </ul>
      )}
    </div>
  );
}
