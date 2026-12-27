import * as THREE from "three";

/**
 * Every rendering setting lives here: light colour, exposure, shadows,
 * screen effects and the two quality tiers.
 */

/**
 * Two dials, 0 = neutral white, 1 = amber.
 * The room itself stays white; warmth comes only from the lamps (and the oak).
 */
export const ROOM_WARMTH = 0.05;
export const LAMP_WARMTH = 0.45;

const mix = (neutral: string, amber: string, k: number) => `#${new THREE.Color(neutral).lerp(new THREE.Color(amber), k).getHexString()}`;

export const LIGHT = {
  sun: { color: mix("#fffdf9", "#ffd3a0", ROOM_WARMTH), intensity: 5.5 },
  /** soft daylight coming in from the window */
  window: { color: mix("#f3f8ff", "#ffe2bf", ROOM_WARMTH), intensity: 13 },
  sky: { top: mix("#ffffff", "#ffe6c8", ROOM_WARMTH), ground: mix("#e8e5e0", "#c9a985", ROOM_WARMTH), intensity: 0.5 },
  /** ceiling lantern */
  room: { color: mix("#fffaf3", "#ffcf94", ROOM_WARMTH), intensity: 3.2 },
  /** table lamps stay a little warmer than the room, on purpose */
  lamp: { color: mix("#ffe9cf", "#ffb765", LAMP_WARMTH), glow: 1.1 },
  environment: 0.36,
} as const;

/** Evening, after the light switch: a dim blue window, and the lantern and lamps carry the room. */
export const NIGHT = {
  sun: { color: "#8fa9d8", intensity: 0.32 },
  window: { color: "#7f9bd0", intensity: 1.4 },
  sky: { top: "#b3b6cc", ground: "#7d6a5e", intensity: 0.36 },
  room: { color: "#ffe0ba", intensity: 2.9 },
  lamp: { glow: 1.75, /** lamps shine this many times stronger than by day */ boost: 2.2 },
  lantern: 0.62,
  environment: 0.09,
} as const;

export const TONE = { mapping: THREE.ACESFilmicToneMapping, exposure: 1.0 } as const;

export const FX = {
  ao: { aoRadius: 0.38, distanceFalloff: 0.7, intensity: 2.6, color: "#3d352e" },
  /** edge smoothing samples per pixel */
  multisampling: 4,
  /** only pixels brighter than white glow: lamps, screen, window */
  bloom: { intensity: 0.28, luminanceThreshold: 1.35, luminanceSmoothing: 0.35 },
  /**
   * Light blur while the camera travels: seconds the shutter is open, longest smear (share of the picture),
   * samples per pixel, and the speed (pictures per second) below which there is none.
   */
  motionBlur: { shutter: 1 / 200, max: 0.014, samples: 8, from: 0.12 },
  vignette: { offset: 0.2, darkness: 0.28 },
} as const;

export type Quality = "high" | "low";

export const TIERS = {
  high: { dpr: [1, 1.5] as [number, number], effects: true, reflections: true, sunShadow: 2048, roomShadow: 1024 },
  low: { dpr: [1, 1.25] as [number, number], effects: false, reflections: false, sunShadow: 1024, roomShadow: 0 },
} as const;

/**
 * Computers start on "high"; phones and visitors saving data start on "low".
 * A computer keeps "high" unless it is measured to be unusable (see EASE_OFF).
 * `?q=low` or `?q=high` forces a tier.
 */
export function pickQuality(): Quality {
  if (typeof window === "undefined") return "high";
  const q = new URLSearchParams(window.location.search).get("q");
  if (q === "low" || q === "high") return q;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const phone = window.matchMedia("(pointer: coarse)").matches && Math.min(window.screen.width, window.screen.height) < 820;
  return phone || nav.connection?.saveData ? "low" : "high";
}

/**
 * What happens when movement is measured to be slow. Each step draws fewer pixels,
 * only while the camera moves: at rest the picture is always at full sharpness, with every effect.
 * The lighter tier is the last resort, only when even the last step is unusable.
 */
export const EASE_OFF = {
  steps: [
    { below: 40, scale: 0.85 },
    { below: 28, scale: 0.7 },
  ],
  unusableFps: 10,
} as const;
