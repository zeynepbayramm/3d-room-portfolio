"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { appName } from "./icons";
import type { Metrics } from "./metrics";
import { link } from "./store";
import { boxOf, SIZES, type Action, type Box, type Win } from "./windows";

type Props = {
  win: Win;
  front: boolean;
  m: Metrics;
  z: number;
  /** centre of this app's dock icon, where the window shrinks to */
  dock: { x: number; y: number };
  send: (a: Action) => void;
  children: ReactNode;
};

/** Window with a title bar: drag to move, double click to enlarge, corner to resize. */
export default function Window({ win, front, m, z, dock, send, children }: Props) {
  const { app } = win;
  const root = useRef<HTMLElement>(null);
  const grab = useRef<{ x: number; y: number; box: Box; size: boolean } | null>(null);
  const box = boxOf(win, m);
  const { fixed, minW, minH } = SIZES[app];
  const name = appName(app);

  // the window in front takes the keyboard; on touch screens only the window itself, so no keyboard pops up
  useEffect(() => {
    if (!front || root.current?.contains(document.activeElement)) return;
    const first = matchMedia("(pointer: coarse)").matches ? null : root.current?.querySelector<HTMLElement>("[data-autofocus]");
    (first ?? root.current)?.focus({ preventScroll: true });
  }, [front]);

  const start = (size: boolean) => (e: PointerEvent<HTMLElement>) => {
    if (e.button || m.compact || (win.max && size) || (e.target as Element).closest("button")) return;
    const [x, y] = link.toDesktop(e.clientX, e.clientY);
    grab.current = { x, y, box, size };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const g = grab.current;
    if (!g || win.max) return;
    const [x, y] = link.toDesktop(e.clientX, e.clientY);
    const dx = x - g.x;
    const dy = y - g.y;
    send({ do: "place", app, box: g.size ? { w: Math.max(minW, g.box.w + dx), h: Math.max(minH, g.box.h + dy) } : { x: g.box.x + dx, y: g.box.y + dy } });
  };
  const end = () => {
    grab.current = null;
  };
  const handle = (size: boolean) => ({ onPointerDown: start(size), onPointerMove: move, onPointerUp: end, onPointerCancel: end });

  const style = m.compact
    ? undefined
    : {
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        zIndex: z,
        transform: win.min ? `translate(${dock.x - box.x - box.w / 2}px, ${dock.y - box.y - box.h / 2}px) scale(0.08)` : undefined,
      };
  return (
    <section
      ref={root}
      role="dialog"
      aria-label={name}
      tabIndex={-1}
      inert={win.min || (m.compact && !front)}
      className={`mac-window ${front ? "is-front" : ""} ${win.min ? "is-min" : ""} ${win.max ? "is-max" : ""}`}
      style={style}
      onPointerDownCapture={() => !front && send({ do: "front", app })}
      onFocusCapture={() => !front && send({ do: "front", app })}
      onKeyDown={(e) => e.key !== "Escape" && e.stopPropagation()}
    >
      <header {...handle(false)} onDoubleClick={(e) => !fixed && !m.compact && !(e.target as Element).closest("button") && send({ do: "max", app })}>
        <span className="mac-lights">
          <button type="button" aria-label={`Close ${name}`} title="Close" onClick={() => send({ do: "close", app })}>
            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 3.5l5 5M8.5 3.5l-5 5" /></svg>
          </button>
          <button type="button" aria-label={`Minimize ${name}`} title="Minimize" onClick={() => send({ do: "min", app })}>
            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 6h6" /></svg>
          </button>
          {!m.compact && (
            <button type="button" aria-label={win.max ? `Restore ${name}` : `Maximize ${name}`} title={win.max ? "Restore" : "Maximize"} disabled={fixed} onClick={() => send({ do: "max", app })}>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 3v6M3 6h6" /></svg>
            </button>
          )}
        </span>
        <h2>{name}</h2>
      </header>
      <div className="mac-body">{children}</div>
      {!m.compact && !fixed && !win.max && <i className="mac-corner" {...handle(true)} />}
    </section>
  );
}
