import * as THREE from "three";
import { LAYOUT, VIEWPOINTS } from "./room";
import { STOPS, stopPose } from "./stops";

/**
 * Every place a visitor can go to: "main" (the whole room), the bed, and the objects in
 * stops.ts. A new entry in STOPS is a place at once; nothing has to be added here.
 */
export type Pose = { position: THREE.Vector3; yaw: number; pitch: number; fov: number };
export type Lens = { fov: number; width: number; height: number };

export const HOME = "main";

/** Names shown in the room, the same as in the menu; others use their own label. */
const NAMES: Record<string, string> = { monitor: "Projects", pegboard: "About", certificate: "Education", phone: "Contact", bed: "Bed" };

/** Something in the room that can be clicked, pointed at or dragged towards. */
export type Target = {
  id: string;
  name: string;
  /** middle of the click area */
  center: THREE.Vector3;
  rotation: THREE.Euler;
  size: [number, number, number];
};

const DEPTH = 0.06;
const { bed } = LAYOUT;

export const TARGETS: Target[] = [
  {
    id: "bed",
    name: NAMES.bed,
    center: new THREE.Vector3(bed.x, 0.28, bed.z),
    rotation: new THREE.Euler(),
    size: [bed.w, 0.56, bed.l],
  },
  ...STOPS.map((s): Target => {
    const [w, h] = s.hit ?? s.size;
    return { id: s.id, name: NAMES[s.id] ?? s.label, center: s.center, rotation: s.rotation, size: [w, h, DEPTH] };
  }),
];

/** The places from left to right as seen from the door: the order of the arrow keys and of the menu. */
export const ORDER = ["main", "bed", "certificate", "monitor", "pegboard", "phone", "notes"].filter((id) => id === HOME || TARGETS.some((t) => t.id === id));

/** Zooming out goes one step at a time: from an object to its surroundings, then to the whole room. */
const AROUND: Record<string, string> = { monitor: "desk", pegboard: "desk", phone: "desk" };
export const outwards = (id: string | null) => (id === HOME ? null : ((id && AROUND[id]) ?? HOME));

/** The next place for an arrow key; a view of the surroundings counts as just left of its first object. */
export function alongside(id: string | null, step: number) {
  const at = ORDER.indexOf(id ?? HOME);
  if (at >= 0) return ORDER[at + step];
  const first = ORDER.findIndex((o) => AROUND[o] === id);
  return ORDER[step > 0 ? first : first - 1];
}

/** Camera pose of a place. */
export function placePose(id: string, { fov, width, height }: Lens): Pose | undefined {
  const stop = STOPS.find((s) => s.id === id);
  if (stop) return stopPose(stop, fov, width, height);
  const v = VIEWPOINTS.find((p) => p.id === id);
  return v && { position: new THREE.Vector3(...v.position), yaw: v.yaw, pitch: v.pitch, fov };
}

export const turn = (from: number, to: number) => {
  const d = (to - from) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
};

/** least turn (radians) that counts as "over there", and how closely a place must lie in the asked direction */
const MIN_TURN = 0.08;
const MIN_ALIGNMENT = 0.6;

/**
 * The place in a direction as seen from a pose; right and up are positive.
 * `reach` (radians) is how far the visitor is pulling: a longer drag goes past the nearest place.
 */
export function placeTowards(from: Pose, current: string | null, right: number, up: number, reach: number) {
  const len = Math.hypot(right, up) || 1;
  const [dx, dy] = [right / len, up / len];
  let best: string | null = null;
  let cost = Infinity;
  for (const t of TARGETS) {
    if (t.id === current) continue;
    const to = t.center.clone().sub(from.position);
    const x = -turn(from.yaw, Math.atan2(-to.x, -to.z));
    const y = Math.atan2(to.y, Math.hypot(to.x, to.z)) - from.pitch;
    const along = x * dx + y * dy;
    if (along < MIN_TURN || along / Math.hypot(x, y) < MIN_ALIGNMENT) continue;
    const c = Math.hypot(x - dx * reach, y - dy * reach);
    if (c < cost) [cost, best] = [c, t.id];
  }
  return best;
}
