"use client";

import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { portfolio } from "@/content/portfolio";
import { leaveStop, useRoomFocus } from "@/lib/roomFocus";
import About, { type AboutTab } from "./apps/About";
import Calculator from "./apps/Calculator";
import Calendar from "./apps/Calendar";
import Experience from "./apps/Experience";
import Notes from "./apps/Notes";
import Projects from "./apps/Projects";
import Settings, { Paper } from "./apps/Settings";
import Terminal from "./apps/Terminal";
import { APPS, appIcon, appName, folderIcon, type AppId } from "./icons";
import MenuBar, { type Menu } from "./MenuBar";
import { folderSpot, foldersShown } from "./metrics";
import Search from "./Search";
import { link, useDesktop } from "./store";
import Todo from "./Todo";
import { useNow } from "./useDesktopTexture";
import Window from "./Window";
import { frontOf, SIZES, windows, type Action } from "./windows";
import "./mac.css";

/**
 * The computer the visitor uses: real page content, laid over the laptop's screen by ScreenLink.
 * It appears once the camera has arrived; before that the laptop shows a picture of the same desktop.
 */
export default function Desktop() {
  const { place, arrived } = useRoomFocus();
  const active = place === "monitor" && arrived;
  const { metrics: m, wallpaper, dark } = useDesktop();
  const now = useNow(active);
  const [wins, send] = useReducer(windows, []);
  const [project, setProject] = useState<number | null>(null);
  const [aboutTab, setAboutTab] = useState<AboutTab>("about");
  const [searching, setSearching] = useState(false);
  const desk = useRef<HTMLDivElement>(null);
  const front = frontOf(wins);

  useLayoutEffect(() => {
    link.el = desk.current;
    return () => {
      link.el = null;
    };
  }, []);

  // arriving moves the keyboard to the desktop
  useEffect(() => {
    if (active) desk.current?.focus({ preventScroll: true });
    else setSearching(false);
  }, [active]);
  // so does closing or minimising the last window
  const idle = active && !front && !searching;
  useEffect(() => {
    if (idle && (document.activeElement === document.body || document.activeElement?.closest("[inert]"))) desk.current?.focus({ preventScroll: true });
  }, [idle]);

  // Escape closes the search or the window in front, and only then leaves the computer
  const top = front?.app;
  useEffect(() => {
    if (!active || (!top && !searching)) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as Element;
      if (e.key !== "Escape" || !(t === document.body || t.closest?.("[data-mac]")) || t.closest?.("[data-open]")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (searching) setSearching(false);
      else if (top) send({ do: "close", app: top });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active, top, searching]);

  const openApp = (app: AppId) => send({ do: "open", app, m });

  // an app asked for from the room opens on arrival, or never when the visitor goes elsewhere
  const wanted = useRef<AppId | null>(null);
  useEffect(() => {
    const want = (e: Event) => void (wanted.current = (e as CustomEvent<AppId>).detail);
    window.addEventListener("mac:open", want);
    return () => window.removeEventListener("mac:open", want);
  }, []);
  useEffect(() => {
    if (place !== "monitor") wanted.current = null;
    else if (active && wanted.current) {
      send({ do: "open", app: wanted.current, m });
      wanted.current = null;
    }
  }, [place, active, m]);

  const openProject = (i: number | null) => {
    setProject(i);
    openApp("projects");
  };

  const openAbout = (tab: AboutTab) => {
    setAboutTab(tab);
    openApp("about");
  };

  const { items } = portfolio.projects;
  const act = (a: "close" | "min" | "max") => () => top && send({ do: a, app: top } as Action);
  const menus: Menu[] = [
    {
      id: "logo",
      label: "✿",
      name: "Main menu",
      items: [
        { label: "Settings…", run: () => openApp("settings") },
        { label: "Search…", run: () => setSearching(true) },
        { label: "Close All Windows", run: () => send({ do: "closeAll" }), off: !wins.length },
        "line",
        { label: "Back to the Room", run: leaveStop },
      ],
    },
    {
      id: "app",
      label: top ? appName(top) : "Zeynep",
      items: top ? [{ label: "Close Window", run: act("close") }] : APPS.slice(0, 3).map((a) => ({ label: `Open ${a.name}`, run: () => openApp(a.id) })),
    },
  ];
  if (!m.compact)
    menus.push({
      id: "window",
      label: "Window",
      items: [
        { label: "Minimize", run: act("min"), off: !top },
        { label: front?.max ? "Restore" : "Maximize", run: act("max"), off: !top || SIZES[top].fixed },
        ...(wins.length ? (["line"] as const) : []),
        ...APPS.filter((a) => wins.some((w) => w.app === a.id)).map((a) => ({ label: a.name, checked: a.id === top, run: () => openApp(a.id) })),
      ],
    });

  const dockW = APPS.length * m.icon + (APPS.length - 1) * m.gap + m.pad * 2;
  const dockSpot = (app: AppId) => ({
    x: (m.w - dockW) / 2 + m.pad + APPS.findIndex((a) => a.id === app) * (m.icon + m.gap) + m.icon / 2,
    y: m.h - m.bottom - m.pad - m.icon / 2,
  });

  // drawn in a fixed order, so a window keeps its state and the dragged one its pointer when it comes to the front
  const open = APPS.filter((a) => wins.some((w) => w.app === a.id)).map(({ id }) => {
    const win = wins.find((w) => w.app === id)!;
    return (
      <Window key={id} win={win} front={win === front && active} m={m} z={10 + wins.indexOf(win)} dock={dockSpot(id)} send={send}>
        {id === "projects" && <Projects open={project} onOpen={setProject} />}
        {id === "experience" && <Experience />}
        {id === "about" && <About tab={aboutTab} onTab={setAboutTab} />}
        {id === "notes" && <Notes />}
        {id === "terminal" && <Terminal openApp={openApp} openProject={openProject} quit={() => send({ do: "close", app: "terminal" })} />}
        {id === "calendar" && <Calendar today={now} />}
        {id === "calculator" && <Calculator />}
        {id === "settings" && <Settings />}
      </Window>
    );
  });

  return (
    <div data-mac="" className={`mac ${active ? "is-on" : ""} ${dark ? "is-dark" : ""} ${m.compact ? "is-compact" : ""}`} inert={!active}>
      <div ref={desk} className="mac-desk" role="region" aria-label="Zeynep’s computer" tabIndex={-1} style={{ width: m.w, height: m.h, fontSize: m.text }}>
        <Paper id={wallpaper} w={1600} h={1000} className="mac-paper-bg" />
        {items.slice(0, foldersShown(m, items.length)).map((p, i) => {
          const { x, y } = folderSpot(m, i);
          return (
            <button key={i} type="button" className="mac-folder" style={{ left: x, top: y, width: m.folder.cell, fontSize: m.folder.text }} onClick={() => openProject(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={folderIcon(i)} alt="" width={m.folder.size} height={m.folder.size} />
              <span><Todo>{p.name}</Todo></span>
            </button>
          );
        })}
        {!m.compact && open}
        <nav className="mac-dock" aria-label="Apps" style={{ bottom: m.bottom, padding: m.pad, gap: m.gap, borderRadius: m.icon * 0.4 }}>
          {APPS.map((a) => {
            const win = wins.find((w) => w.app === a.id);
            return (
              <button key={a.id} type="button" aria-label={a.name} data-open-app={win ? "" : undefined} onClick={() => (a.id === "projects" && !win ? openProject(null) : a.id === top ? send({ do: "min", app: a.id }) : openApp(a.id))}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={appIcon(a.id, now)} alt="" width={m.icon} height={m.icon} />
                <span aria-hidden="true">{a.name}</span>
              </button>
            );
          })}
        </nav>
        {searching && <Search today={now} openApp={openApp} openProject={openProject} openAbout={openAbout} onClose={() => setSearching(false)} />}
        <MenuBar m={m} menus={menus} now={now} onSearch={() => setSearching((v) => !v)} onClock={() => openApp("calendar")} />
      </div>
      {m.compact && <div className={`mac-sheet ${front ? "is-open" : ""}`}>{open}</div>}
    </div>
  );
}
