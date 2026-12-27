/**
 * Drawing pauses while the camera rests (FramePacer). Anything else that moves
 * or fades calls keepDrawing() with the time it needs.
 */
let until = 0;

export const isActive = () => performance.now() < until;

export function keepDrawing(ms = 200) {
  until = Math.max(until, performance.now() + ms);
  window.dispatchEvent(new Event("room:active"));
}

export const lessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
