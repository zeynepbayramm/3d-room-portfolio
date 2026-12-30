"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { portfolio } from "@/content/portfolio";
import { APPS, type AppId } from "../icons";
import { setDesktop } from "../store";
import { WALLPAPERS } from "../wallpapers";
import Todo from "../Todo";

type Line = { mine?: boolean; text: string };
type Props = { openApp: (id: AppId) => void; openProject: (i: number) => void; quit: () => void };

/** Lower case without accents, so a name such as Kızılay is also found when typed on another keyboard. The dotless i has no accent to take off. */
export const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/\u0131/g, "i").trim();

const HELP = [
  "projects             lists the projects",
  "open <number>        opens it, e.g. open 1",
  "open <app>           e.g. open calendar",
  "experience           lists the internships",
  "about                short bio",
  "education            degree, certificates",
  "achievements         grant and events",
  "contact              contact details",
  "meeting              opens the calendar to request a meeting",
  "wallpaper <name>     " + WALLPAPERS.map((w) => plain(w.name)).join(", "),
  "theme <light|dark>   color of the desktop",
  "date                 date and time",
  "echo <text>          repeats the text",
  "clear                clears the screen",
  "exit                 closes the terminal",
];

export default function Terminal({ openApp, openProject, quit }: Props) {
  const [lines, setLines] = useState<Line[]>([{ text: "Welcome. Type “help” to see the commands." }]);
  const [value, setValue] = useState("");
  const past = useRef<string[]>([]);
  const at = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = end.current?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [lines]);

  const answer = (typed: string): string[] => {
    const [cmd, ...more] = typed.trim().split(/\s+/);
    const arg = more.join(" ");
    const { projects, experience, achievements, about, education, contact } = portfolio;
    switch (plain(cmd)) {
      case "meeting":
        openApp("calendar");
        return ["In the calendar, choose “Request a meeting”."];
      case "help":
        return HELP;
      case "projects":
      case "ls":
        return projects.items.map((p, i) => `${i + 1}  ${p.name}`);
      case "open": {
        const n = Number(arg);
        if (arg && projects.items[n - 1]) {
          openProject(n - 1);
          return [`Opening ${projects.items[n - 1].name}`];
        }
        const app = arg && APPS.find((a) => plain(a.name).startsWith(plain(arg)));
        if (!app) return ["Not found. Type a project number or an app name."];
        openApp(app.id);
        return [`Opening ${app.name}`];
      }
      case "experience":
        return experience.items.map((e) => `${e.period}  ${[e.role, e.company, e.place].filter(Boolean).join(", ")}`.trim());
      case "about":
        return [...about.paragraphs, ...about.notes.map((n) => [n.title, n.when, n.text].filter(Boolean).join(". "))].filter(Boolean);
      case "education":
        return education.items.map((e) => [e.title, e.institution, e.period, e.gpa].filter(Boolean).join(", "));
      case "achievements":
        return achievements.items.map((n) => [n.title, n.when, n.text].filter(Boolean).join(". "));
      case "contact":
        return contact.links.filter((l) => l.value).map((l) => `${l.label}: ${l.kind === "cv" ? "in the About app, under Contact" : l.value}`);
      case "wallpaper": {
        const w = WALLPAPERS.find((p) => plain(p.name) === plain(arg));
        if (!w) return [`Options: ${WALLPAPERS.map((p) => plain(p.name)).join(", ")}`];
        setDesktop({ wallpaper: w.id });
        return [`Wallpaper: ${w.name}`];
      }
      case "theme": {
        const t = plain(arg);
        if (t !== "light" && t !== "dark") return ["Options: light, dark"];
        setDesktop({ dark: t === "dark" });
        return [`Theme: ${t}`];
      }
      case "date":
        return [new Date().toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" })];
      case "echo":
        return [arg];
      default:
        return [`There is no command “${cmd}”. Try “help”.`];
    }
  };

  const run = () => {
    const typed = value;
    setValue("");
    if (!typed.trim()) return setLines((l) => [...l, { mine: true, text: "" }]);
    past.current.push(typed);
    at.current = past.current.length;
    const cmd = plain(typed);
    if (cmd === "clear") return setLines([]);
    if (cmd === "exit") return quit();
    const out = answer(typed).map((text) => ({ text }));
    setLines((l) => [...l, { mine: true, text: typed }, ...out].slice(-300));
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) return run();
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    at.current = Math.min(past.current.length, Math.max(0, at.current + (e.key === "ArrowUp" ? -1 : 1)));
    setValue(past.current[at.current] ?? "");
  };

  return (
    <div className="mac-scroll mac-term" onClick={() => !window.getSelection()?.toString() && input.current?.focus()}>
      <div role="log">
        {lines.map((l, i) => (
          <p key={i}>
            {l.mine && <b>zeynep ~ </b>}
            {l.mine ? l.text : <Todo>{l.text}</Todo>}
          </p>
        ))}
      </div>
      <label>
        <b>zeynep ~ </b>
        <input ref={input} data-autofocus aria-label="Command" value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
      </label>
      <div ref={end} />
    </div>
  );
}
