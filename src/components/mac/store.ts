import { useSyncExternalStore } from "react";
import type { AppId } from "./icons";
import { metricsFor, type Metrics } from "./metrics";

/** Things both the picture on the laptop and the live desktop need to know. */
export type DesktopState = { wallpaper: string; dark: boolean; metrics: Metrics };

const KEY = "zeynep-desktop";
const first: DesktopState = { wallpaper: "dawn", dark: false, metrics: metricsFor(1000) };
let state = first;
let loaded = false;
const listeners = new Set<() => void>();

/** Browser storage can be switched off; everything also works without it. */
export function recall<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function remember(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* kept for this visit only */
  }
}

const read = () => {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    const saved = recall<Partial<DesktopState>>(KEY, {});
    state = { ...state, wallpaper: String(saved?.wallpaper ?? state.wallpaper), dark: saved?.dark === true };
  }
  return state;
};

export function setDesktop(change: Partial<DesktopState>) {
  state = { ...read(), ...change };
  if (change.wallpaper !== undefined || change.dark !== undefined) remember(KEY, { wallpaper: state.wallpaper, dark: state.dark });
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useDesktop = () => useSyncExternalStore(subscribe, read, () => first);
export const getDesktop = read;

/**
 * Link between the page and the 3D screen: ScreenLink writes the CSS matrix that lays
 * the desktop exactly over the laptop, and turns a point of the page into desktop pixels.
 */
export const link: { el: HTMLElement | null; toDesktop: (x: number, y: number) => [number, number] } = {
  el: null,
  toDesktop: (x, y) => [x, y],
};

/** Asks the computer to open an app once the visitor has arrived in front of it. */
export const openWhenThere = (app: AppId) => window.dispatchEvent(new CustomEvent("mac:open", { detail: app }));
