"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ORDER } from "@/config/places";
import { goTo, isStop, useRoomFocus } from "@/lib/roomFocus";

/** `tile` = top and bottom colour of the icon tile. */
type Item = { id: string; name: string; tile: [string, string]; icon: ReactNode };

/** Each icon shows the object the camera goes to. */
const ITEMS: Item[] = [
  { id: "main", name: "Room", tile: ["#fffdf9", "#ece2d4"], icon: <><path d="M4.5 11.2 12 4.6l7.5 6.6" /><path d="M6.6 9.6v9.2h10.8V9.6" /><path d="M12 15.9c-1.9-1.2-2.6-2-2.6-3a1.35 1.35 0 0 1 2.6-.5 1.35 1.35 0 0 1 2.6.5c0 1-.7 1.8-2.6 3Z" /></> },
  { id: "bed", name: "Bed", tile: ["#fdeee4", "#f0c9ae"], icon: <><path d="M3.5 5.5v13.5M3.5 16h17M20.5 19v-4.5a2.5 2.5 0 0 0-2.5-2.5h-14.5" /><path d="M6 12v-1.5a1.5 1.5 0 0 1 1.5-1.5h2.5a1.5 1.5 0 0 1 1.5 1.5v1.5" /></> },
  { id: "certificate", name: "Education", tile: ["#e4ecdf", "#a9bda2"], icon: <><rect x="3" y="4.5" width="18" height="13" rx="1" /><path d="M7 8.5h10M7 11.5h5" /><circle cx="16" cy="13" r="1.9" /><path d="m14.9 14.7-.6 5 1.7-1 1.7 1-.6-5" /></> },
  { id: "monitor", name: "Projects", tile: ["#e3eef6", "#a9c4d8"], icon: <><path d="M5.5 5.5h13v9.3h-13z" /><path d="M3 18.5h18" /><path d="m10.3 8.4-1.8 1.8 1.8 1.8M13.7 8.4l1.8 1.8-1.8 1.8" /></> },
  { id: "pegboard", name: "About", tile: ["#fae6e2", "#e6b0ab"], icon: <><rect x="3.5" y="4.5" width="17" height="15" rx="1.2" /><path d="M6.5 8.6h5.2v7.4H6.5zM14.6 8.6h3v3h-3zM14.6 14.2h3" /><path d="M9.1 7.3v1.3" /></> },
  { id: "phone", name: "Contact", tile: ["#ece7f0", "#bfb2cb"], icon: <><rect x="7" y="3" width="10" height="18" rx="2.2" /><path d="M10.7 5.6h2.6M10.5 18.4h3" /></> },
  { id: "notes", name: "Notes", tile: ["#fbf3d3", "#ecd78f"], icon: <><path d="M19.5 10.5v-5h-15v14h6" /><circle cx="12" cy="5.5" r="1.6" /><path d="M7.8 10.5h6M7.8 13.5h3.5" /><path d="m13 19.8.7-2.9 5.6-5.6 2.2 2.2-5.6 5.6-2.9.7Z" /></> },
];

/** Same places and order as the arrow keys; a place that is not in the room yet gets no button. */
const DOCK = ORDER.flatMap((id) => ITEMS.filter((item) => item.id === id));

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-[#3b352e] focus-visible:ring-offset-2";
const GLASS = "border border-white/70 bg-white/80 text-[#3b352e] shadow-[0_6px_24px_rgba(59,53,46,0.16)] backdrop-blur-md";

const ZOOM = 0.36; // extra size of the tile right under the pointer
const ROOM_AROUND = 34 + 6 * (DOCK.length - 1); // px: dock margins, padding and gaps
const TILE = `min(3.5rem, calc((100vw - ${ROOM_AROUND}px) / ${DOCK.length}))`; // shrinks until the whole row fits a phone
const REACH = 130; // px over which neighbours grow along

/** Icon dock: tiles swell towards the pointer, the name pops up above, a dot marks the current place. */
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
        className="flex h-full items-end gap-1.5 pb-3 sm:gap-2"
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
                className={`group block size-full rounded-[24%] ${FOCUS}`}
              >
                <span
                  className="grid size-full place-items-center rounded-[24%] text-[#3b352e] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_2px_6px_rgba(59,53,46,0.2)] transition-[filter] group-active:brightness-90"
                  style={{ background: `linear-gradient(${item.tile[0]}, ${item.tile[1]})` }}
                >
                  <svg viewBox="0 0 24 24" className="size-[60%]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {item.icon}
                  </svg>
                </span>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-full left-1/2 mb-3 origin-bottom -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs transition duration-200 ease-out group-focus-visible:scale-100 group-focus-visible:opacity-100 [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:group-hover:opacity-100 ${GLASS} ${tapped === item.id ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
                >
                  {item.name}
                </span>
              </button>
              <span aria-hidden="true" className={`absolute -bottom-2 left-1/2 size-1 -translate-x-1/2 rounded-full bg-[#3b352e] transition-opacity ${on ? "" : "opacity-0"}`} />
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
