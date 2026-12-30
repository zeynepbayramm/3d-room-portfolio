import type { AppId } from "./icons";
import type { Metrics } from "./metrics";

export type Box = { x: number; y: number; w: number; h: number };
export type Win = Box & { app: AppId; min: boolean; max: boolean };
/** Back to front: the last one is on top. */
export type Wins = Win[];

/** Preferred and smallest size of each app's window. */
export const SIZES: Record<AppId, { w: number; h: number; minW: number; minH: number; fixed?: boolean }> = {
  projects: { w: 660, h: 440, minW: 420, minH: 280 },
  experience: { w: 600, h: 450, minW: 360, minH: 260 },
  about: { w: 600, h: 430, minW: 380, minH: 260 },
  notes: { w: 560, h: 380, minW: 380, minH: 240 },
  terminal: { w: 540, h: 340, minW: 320, minH: 200 },
  calendar: { w: 620, h: 410, minW: 520, minH: 330 },
  calculator: { w: 232, h: 356, minW: 232, minH: 356, fixed: true },
  settings: { w: 500, h: 360, minW: 380, minH: 280 },
};

export type Action =
  | { do: "open"; app: AppId; m: Metrics }
  | { do: "close" | "front" | "min" | "max"; app: AppId }
  | { do: "place"; app: AppId; box: Partial<Box> }
  | { do: "closeAll" };

/** Room for windows: under the menu bar, above the dock. */
const room = (m: Metrics) => ({ top: m.bar + 6, bottom: m.h - m.bottom - m.icon - m.pad * 2 - 8 });

/** Where a window really goes: always with its title bar in reach, whatever the screen size. */
export function boxOf(win: Win, m: Metrics): Box {
  const { top, bottom } = room(m);
  if (win.max) return { x: 0, y: m.bar, w: m.w, h: bottom - m.bar + 2 };
  const w = Math.min(win.w, m.w - 16);
  const h = Math.min(win.h, m.h - m.bar - 12);
  return { w, h, x: Math.min(Math.max(win.x, 90 - w), m.w - 90), y: Math.min(Math.max(win.y, m.bar), Math.max(top, m.h - 60)) };
}

export function windows(state: Wins, a: Action): Wins {
  if (a.do === "closeAll") return [];
  const win = state.find((w) => w.app === a.app);
  const rest = state.filter((w) => w.app !== a.app);
  if (a.do === "open") {
    if (win) return [...rest, { ...win, min: false }];
    const { w, h } = SIZES[a.app];
    const { top, bottom } = room(a.m);
    const step = state.length * 26;
    // a little left of the middle, so the folders stay visible
    const x = Math.max(12, (a.m.w - w) / 2 - 40) + step;
    const y = top + Math.max(0, (bottom - top - h) / 3) + (step % 78);
    return [...rest, { app: a.app, x, y, w, h: Math.min(h, bottom - top), min: false, max: false }];
  }
  if (!win) return state;
  if (a.do === "front") return state[state.length - 1] === win ? state : [...rest, win];
  if (a.do === "close") return rest;
  // a minimised window goes to the back, so the next one takes over
  if (a.do === "min") return [{ ...win, min: true }, ...rest];
  if (a.do === "place") return state.map((w) => (w === win ? { ...w, ...a.box } : w));
  return [...rest, { ...win, max: !win.max }];
}

export const frontOf = (wins: Wins) => {
  const top = wins[wins.length - 1];
  return top && !top.min ? top : undefined;
};
