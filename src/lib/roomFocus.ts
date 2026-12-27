import { useSyncExternalStore } from "react";

/** Objects the camera can glide right up to. */
export const STOP_IDS = ["monitor", "pegboard", "certificate", "phone", "notes"] as const;
export type StopId = (typeof STOP_IDS)[number];

export type RoomFocus = {
  /** viewpoint or object the camera is at or heading to; null while the visitor walks freely */
  place: string | null;
  /** true once the camera has settled there */
  arrived: boolean;
};

export const isStop = (id: string | null): id is StopId => (STOP_IDS as readonly (string | null)[]).includes(id);

let focus: RoomFocus = { place: null, arrived: false };
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const getFocus = () => focus;

/** Called by the camera only. */
export function setFocus(place: string | null, arrived: boolean) {
  if (focus.place === place && focus.arrived === arrived) return;
  focus = { place, arrived };
  listeners.forEach((fn) => fn());
}

/** Where the camera is or is heading; use it to show an object's content or mark a menu item. */
export const useRoomFocus = () => useSyncExternalStore(subscribe, getFocus, getFocus);

/** Glide to a viewpoint (config/room.ts) or an object (config/stops.ts). */
export const goTo = (id: string) => window.dispatchEvent(new CustomEvent("room:goto", { detail: id }));

/** Step back: from an object on the desk to the desk, from anywhere else to the whole room. */
export const leaveStop = () => {
  if (focus.place && focus.place !== "main") window.dispatchEvent(new Event("room:leave"));
};
