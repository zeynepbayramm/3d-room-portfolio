import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { keepDrawing } from "./activity";

/** seconds from day to night and back */
const FADE = 1.8;

let night = false;
/** 0 = day, 1 = night; runs smoothly between them */
let mix = 0;
const watchers = new Set<() => void>();
const painters = new Set<(k: number) => void>();

export function toggleNight() {
  night = !night;
  keepDrawing(FADE * 1000 + 400);
  watchers.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  watchers.add(fn);
  return () => void watchers.delete(fn);
};
export const useNight = () => useSyncExternalStore(subscribe, () => night, () => false);

/** Runs `paint` with the current mix, now and whenever it changes. For lights and materials. */
export function useNightMix(paint: (k: number) => void) {
  const latest = useRef(paint);
  useLayoutEffect(() => {
    latest.current = paint;
    paint(ease(mix));
  });
  useLayoutEffect(() => {
    const run = (k: number) => latest.current(k);
    painters.add(run);
    return () => void painters.delete(run);
  }, []);
}

const ease = (t: number) => t * t * (3 - 2 * t);

/** Called once per frame by the room's lighting. */
export function stepNight(delta: number) {
  const goal = night ? 1 : 0;
  if (mix === goal) return;
  const step = Math.min(delta, 0.1) / FADE;
  mix = goal > mix ? Math.min(goal, mix + step) : Math.max(goal, mix - step);
  keepDrawing(300);
  painters.forEach((fn) => fn(ease(mix)));
}
