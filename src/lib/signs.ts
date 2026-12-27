import { useSyncExternalStore } from "react";
import type { Object3D } from "three";

/**
 * Everything in the room that can be clicked. Whatever is listed here gets a thin frame while
 * it is pointed at (components/ClickSigns.tsx, positions from components/room/SignTracker.tsx).
 */
export type Sign = {
  id: string;
  /** for screen readers */
  name: string;
  /** stands in the middle of the click area, turned like it */
  at: Object3D;
  size: [number, number, number];
  /** for things that react on the spot; places are opened with goTo */
  press?: () => void;
  /** the same action is already offered to the keyboard by another sign */
  repeat?: boolean;
  /** its frame shows by itself a few times at the start, because nobody would look for it */
  hint?: boolean;
};

/** the parts of a sign on the page, moved along with the room without re-rendering */
export type SignParts = {
  frame: SVGPathElement | null;
  button: HTMLElement | null;
  /** follows the room until this moment (performance.now()); hidden signs stay put to save work */
  until: number;
};
export const signParts = new Map<string, SignParts>();
/** Puts the signs in place at once; set by SignTracker. The room may not be drawing when a sign appears. */
export const signTracker = { place: () => {} };

type State = { signs: Sign[]; hovered: string | null; used: boolean };
let state: State = { signs: [], hovered: null, used: false };
const listeners = new Set<() => void>();
const set = (change: Partial<State>) => {
  state = { ...state, ...change };
  listeners.forEach((fn) => fn());
};

export function putSign(sign: Sign) {
  const others = state.signs.filter((s) => s.id !== sign.id);
  set({ signs: [...others, sign].sort((a, b) => a.id.localeCompare(b.id)) });
}
export function dropSign(id: string) {
  set({ signs: state.signs.filter((s) => s.id !== id), hovered: state.hovered === id ? null : state.hovered });
}
export function hoverSign(id: string, on: boolean) {
  if (on ? state.hovered !== id : state.hovered === id) set({ hovered: on ? id : null });
}
/** The visitor has clicked something in the room, so the hint has done its work. */
export function signUsed() {
  if (!state.used) set({ used: true });
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const getSigns = () => state.signs;
export const useSigns = () => useSyncExternalStore(subscribe, () => state, () => state);
