/**
 * Sizes of the desktop, in its own pixels. The picture on the laptop seen from the room
 * (useDesktopTexture) and the live desktop (Desktop.tsx) both use them, so one fades into the other unnoticed.
 */
export type Metrics = {
  /** size of the desktop; the shape follows the laptop's 16:10 screen */
  w: number;
  h: number;
  /** small screens: larger controls for their size, and windows open over the page */
  compact: boolean;
  bar: number;
  icon: number;
  gap: number;
  pad: number;
  bottom: number;
  text: number;
  folder: { cell: number; size: number; top: number; text: number };
};

export function metricsFor(width: number): Metrics {
  const compact = width < 560;
  const w = Math.round(compact ? Math.max(300, width) : Math.min(1240, Math.max(760, width)));
  const h = Math.round(w / 1.6);
  return compact
    ? { w, h, compact, bar: 24, icon: 31, gap: 4, pad: 5, bottom: 5, text: 12, folder: { cell: 78, size: 42, top: 34, text: 11 } }
    : { w, h, compact, bar: 28, icon: 50, gap: 9, pad: 8, bottom: 8, text: 13, folder: { cell: 104, size: 60, top: 44, text: 12.5 } };
}

/** Width of the camera housing at the top edge of the screen. */
export const notch = (m: Metrics) => ({ w: m.w * 0.105, h: m.bar - 3 });

/** Folders on the desktop: down the right side, or in a row on small screens. */
export function folderSpot(m: Metrics, i: number) {
  const { cell, top } = m.folder;
  if (m.compact) return { x: 8 + i * cell, y: top };
  const perColumn = Math.max(1, Math.floor((m.h - top - 90) / (cell + 6)));
  return { x: m.w - 12 - cell * (1 + Math.floor(i / perColumn)), y: top + (i % perColumn) * (cell + 6) };
}
export const foldersShown = (m: Metrics, n: number) => (m.compact ? Math.min(n, Math.floor((m.w - 16) / m.folder.cell)) : n);

const WEEKDAY = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const DAY = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" });
const TIME = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
/** Visitor's own time, as shown in the menu bar. */
export const clockText = (d: Date, compact: boolean) => (compact ? TIME.format(d) : `${WEEKDAY.format(d)} ${DAY.format(d)}  ${TIME.format(d)}`);
