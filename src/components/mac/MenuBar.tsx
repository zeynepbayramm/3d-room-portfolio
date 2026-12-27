"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { clockText, notch, type Metrics } from "./metrics";

export type MenuItem = { label: string; run: () => void; off?: boolean; checked?: boolean } | "line";
export type Menu = { id: string; label: string; name?: string; items: MenuItem[] };

type Props = { m: Metrics; menus: Menu[]; now: Date; onSearch: () => void; onClock: () => void };

/** Menu bar: click or arrow keys, like on a computer. */
export default function MenuBar({ m, menus, now, onSearch, onClock }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const close = (refocus = false) => {
    if (refocus && open) root.current?.querySelector<HTMLElement>(`[data-menu="${open}"]`)?.focus();
    setOpen(null);
  };

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>("[role=menu] button:not(:disabled)")?.focus();
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);

  const onKey = (e: KeyboardEvent) => {
    if (!open) return;
    const list = [...root.current!.querySelectorAll<HTMLElement>("[role=menu] button:not(:disabled)")];
    const at = list.indexOf(document.activeElement as HTMLElement);
    const side = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (e.key === "ArrowDown") list[(at + 1) % list.length]?.focus();
    else if (e.key === "ArrowUp") list[(at - 1 + list.length) % list.length]?.focus();
    else if (side) setOpen(menus[(menus.findIndex((x) => x.id === open) + side + menus.length) % menus.length].id);
    else if (e.key === "Escape") close(true);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const n = notch(m);
  return (
    <div ref={root} className="mac-bar" style={{ height: m.bar }} onKeyDown={onKey} data-open={open ? "" : undefined}>
      {menus.map((menu, i) => (
        <div key={menu.id}>
          <button
            type="button"
            data-menu={menu.id}
            aria-haspopup="menu"
            aria-expanded={open === menu.id}
            aria-label={menu.name}
            className={i === 0 ? "is-logo" : i === 1 ? "is-app" : ""}
            onClick={() => setOpen(open === menu.id ? null : menu.id)}
            onPointerEnter={(e) => e.pointerType === "mouse" && open && setOpen(menu.id)}
          >
            {menu.label}
          </button>
          {open === menu.id && (
            <ul role="menu" aria-label={menu.name ?? menu.label}>
              {menu.items.map((it, k) =>
                it === "line" ? (
                  <li key={k} role="separator" />
                ) : (
                  <li key={k} role="none">
                    <button type="button" role="menuitem" disabled={it.off} onClick={() => { close(); it.run(); }}>
                      <span aria-hidden="true">{it.checked ? "✓" : ""}</span>
                      {it.label}
                    </button>
                  </li>
                ),
              )}
            </ul>
          )}
        </div>
      ))}
      <span className="mac-notch" style={{ width: n.w, height: n.h }} />
      <button type="button" className="is-right" aria-label="Search" title="Search" onClick={onSearch}>
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.6" /><path d="M10.6 10.6 14 14" /></svg>
      </button>
      <button type="button" className="is-clock" title="Open the calendar" onClick={onClock}>
        <time dateTime={now.toISOString()}>{clockText(now, m.compact)}</time>
      </button>
    </div>
  );
}
