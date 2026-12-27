import { useSyncExternalStore } from "react";

/** Which place is pointed out in the room: the one under the mouse, or the one a drag is heading for. */
type Aim = { hovered: string | null; dragging: boolean; target: string | null };

let aim: Aim = { hovered: null, dragging: false, target: null };
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const getAim = () => aim;

export function setAim(change: Partial<Aim>) {
  const next = { ...aim, ...change };
  if (next.hovered === aim.hovered && next.dragging === aim.dragging && next.target === aim.target) return;
  aim = next;
  listeners.forEach((fn) => fn());
}

const pointedOut = () => (aim.dragging ? aim.target : aim.hovered);
export const useAim = () => useSyncExternalStore(subscribe, pointedOut, pointedOut);
