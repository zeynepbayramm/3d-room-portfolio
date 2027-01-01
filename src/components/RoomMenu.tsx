"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ORDER } from "@/config/places";
import { MENU_ICONS } from "./menuIcons";
import { goTo, isStop, useRoomFocus } from "@/lib/roomFocus";

const NAMES: Record<string, string> = {
  main: "Room",
  bed: "Bed",
  certificate: "Education",
  monitor: "Projects",
  pegboard: "About",
  phone: "Contact",
  notes: "Notes",
};

/** Same places and order as the arrow keys; a place that is not in the room yet gets no button. */
const DOCK = ORDER.filter((id) => id in NAMES).map((id) => ({ id, name: NAMES[id] }));

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#3b352e] focus-visible:ring-offset-2";
const GLASS = "border border-white/70 bg-white/80 text-[#3b352e] shadow-[0_6px_24px_rgba(59,53,46,0.16)] backdrop-blur-md";

const ZOOM = 0.36; // extra size of the tile right under the pointer
const ROOM_AROUND = 34 + 6 * (DOCK.length - 1); // px: dock margins, padding and gaps
const TILE = `min(3.5rem, calc((100vw - ${ROOM_AROUND}px) / ${DOCK.length}))`; // shrinks until the whole row fits a phone
const REACH = 130; // px over which neighbours grow along

/** Dock: icons swell towards the pointer, the name pops up above, a rose tile marks the current place. */
function Dock({ active }: { active: string | null }) {
  const list = useRef<HTMLUListElement>(null);
  // touch screens have no hover, so a tap shows the name for a moment
  const [tapped, setTapped] = useState<string | null>(null);
  useEffect(() => {
    if (!tapped) return;
    const t = setTimeout(() => setTapped(null), 1600);
    return () => clearTimeout(t);
  }, [tapped]);

  /** Measures from the resting places of the tiles, so the growing row cannot make them jitter. */
  const swell = (x: number | null) => {
    const ul = list.current;
    if (!ul) return;
    const still = x === null || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = ul.getBoundingClientRect();
    const tiles = [...ul.children] as HTMLElement[];
    const tile = Math.min(56, (window.innerWidth - ROOM_AROUND) / tiles.length);
    const step = tile + parseFloat(getComputedStyle(ul).columnGap);
    tiles.forEach((li, i) => {
      const centre = box.left + box.width / 2 + (i - (tiles.length - 1) / 2) * step;
      const near = still ? 0 : Math.max(0, 1 - Math.abs(x - centre) / REACH);
      li.style.setProperty("--grow", String(1 + ZOOM * near * near * (3 - 2 * near)));
    });
  };

  return (
    <nav
      aria-label="Portfolio"
      style={{ "--tile": TILE } as CSSProperties}
      className={`pointer-events-auto h-[calc(var(--tile)+1.25rem)] rounded-[1.6rem] px-2 sm:px-2.5 ${GLASS}`}
    >
      <ul
        ref={list}
        className="flex h-full items-end gap-1.5 pb-[calc(0.625rem-1px)] sm:gap-2"
        onPointerMove={(e) => e.pointerType === "mouse" && swell(e.clientX)}
        onPointerLeave={() => swell(null)}
      >
        {DOCK.map((item) => {
          // "desk" is the step back from the things on it, so the computer stays marked there
          const on = item.id === (active === "desk" ? "monitor" : active);
          return (
            <li key={item.id} className="relative size-[calc(var(--tile)*var(--grow,1))] transition-[width,height] duration-150 ease-out">
              <button
                type="button"
                aria-label={item.name}
                aria-current={on ? "location" : undefined}
                onClick={() => goTo(item.id)}
                onPointerUp={(e) => e.pointerType !== "mouse" && setTapped(item.id)}
                className={`group block size-full rounded-[26%] ${FOCUS}`}
              >
                <span className={`grid size-full place-items-center rounded-[26%] transition duration-200 group-active:scale-95 ${on ? "bg-[#f3d3ce]" : "group-hover:bg-[#3b352e]/5"}`}>
                  {/* the line keeps its width at every icon size, so it stays clear on phones */}
                  <svg viewBox="0 0 24 24" className="size-[66%] fill-none stroke-[#4a3f3a] stroke-[1.4px]" strokeLinecap="round" aria-hidden="true">
                    {MENU_ICONS[item.id].map((d) => (
                      <path key={d} d={d} vectorEffect="non-scaling-stroke" />
                    ))}
                  </svg>
                </span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-full left-1/2 mb-3 origin-bottom -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs transition duration-200 ease-out group-focus-visible:scale-100 group-focus-visible:opacity-100 [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:group-hover:opacity-100 ${GLASS} ${tapped === item.id ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
                >
                  {item.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Visitor navigation: owner's name at the top, and the portfolio dock at the bottom. */
export default function RoomMenu() {
  const { place: active } = useRoomFocus();
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.startsWith("Arrow")) setHint(false);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.target instanceof HTMLCanvasElement) setHint(false);
    };
    window.addEventListener("keydown", onKey);
    const onWheel = () => setHint(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("wheel", onWheel);
    };
  }, []);

  return (
    <>
      <h1
        className={`pointer-events-none absolute left-[calc(1rem+env(safe-area-inset-left,0px))] top-[calc(1rem+env(safe-area-inset-top,0px))] z-10 select-none rounded-full px-4 py-2 text-sm font-medium ${GLASS}`}
      >
        Zeynep’s Room
      </h1>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 px-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        <p
          className={`rounded-full px-4 py-1.5 text-center text-xs transition-opacity [@media(hover:hover)]:mb-9 duration-500 ${GLASS} ${hint && !isStop(active) ? "" : "invisible opacity-0 [transition-property:opacity,visibility]"}`}
        >
          Drag the room or pick a place
        </p>

        <Dock active={active} />
      </div>
    </>
  );
}
