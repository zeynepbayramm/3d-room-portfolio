import * as THREE from "three";
import type { StopId } from "@/lib/roomFocus";
import { LAPTOP_SCREEN } from "./laptop";
import { HW, LAYOUT } from "./room";

/**
 * Close-up camera stops. `center` and `rotation` describe the object's front face
 * (its normal is local +z) and follow LAYOUT; the camera distance is worked out from
 * the face size and the window shape, so every object fits on wide and narrow screens.
 */
export type Stop = {
  id: StopId;
  label: string;
  center: THREE.Vector3;
  rotation: THREE.Euler;
  /** face width & height (m) */
  size: [number, number];
  /** share of the view the face fills */
  fill: number;
  /** extra height of the eye above the straight-on line, per metre of distance */
  lift: number;
  /** sideways offset per metre of distance: a slight angle reads as a real room, not a flat page */
  side: number;
  /** farthest the camera may stand back; narrower screens widen the lens instead */
  maxDistance: number;
  /** part of the face to frame on upright phone screens: centre offset from the face centre, and size (m) */
  narrow?: { offset: [number, number]; size: [number, number] };
  /** click area (m) when it should be larger than the face */
  hit?: [number, number];
};

const { desk, bookshelf } = LAYOUT;

/** Cork board for visitors' notes on the right wall, above the low shelf (w runs along z). */
export const NOTE_BOARD = { x: HW - 0.004, y: 1.56, z: 0.42, w: 0.92, h: 0.7 };

/**
 * The phone on its stand: middle of the body, facing local +z and leaning back.
 * `lean` is shared with the stand, so the two always touch.
 */
export const PHONE = { x: desk.x + 0.062, y: desk.h + 0.096, z: desk.z + 0.705, yaw: -0.9 - Math.PI / 2, lean: 0.28, w: 0.0715, h: 0.1475, d: 0.0082 };

export const STOPS: Stop[] = [
  {
    id: "monitor",
    label: "Computer",
    ...LAPTOP_SCREEN,
    fill: 0.86,
    lift: 0.03,
    side: 0.03,
    maxDistance: 0.75,
    // a click just beside the screen must not send the visitor away
    hit: [0.4, 0.29],
  },
  {
    id: "pegboard",
    label: "Pegboard",
    center: new THREE.Vector3(HW - 0.02, 1.45, desk.z),
    rotation: new THREE.Euler(0, -Math.PI / 2, 0, "YXZ"),
    size: [1.45, 0.9],
    fill: 0.88,
    // high enough to look over the monitor
    lift: 0.3,
    side: 0.08,
    maxDistance: 1.1,
    narrow: { offset: [-0.24, 0], size: [0.56, 0.74] },
  },
  {
    id: "certificate",
    label: "Certificate",
    // the certificate and the small frame to its left
    center: new THREE.Vector3(bookshelf.x - 0.045, 1.664, bookshelf.z + 0.092),
    rotation: new THREE.Euler(-0.14, 0.15, 0, "XYZ"),
    size: [0.5, 0.24],
    narrow: { offset: [0.1, 0], size: [0.3, 0.24] },
    fill: 0.72,
    lift: 0,
    side: 0.08,
    maxDistance: 0.7,
  },
  {
    id: "phone",
    label: "Phone",
    center: new THREE.Vector3(PHONE.x, PHONE.y, PHONE.z),
    rotation: new THREE.Euler(-PHONE.lean, PHONE.yaw, 0, "YXZ"),
    size: [PHONE.w, PHONE.h],
    fill: 0.84,
    lift: 0.1,
    side: 0.05,
    maxDistance: 0.5,
    hit: [0.15, 0.2],
  },
  {
    id: "notes",
    label: "Notes",
    center: new THREE.Vector3(NOTE_BOARD.x - 0.018, NOTE_BOARD.y, NOTE_BOARD.z),
    rotation: new THREE.Euler(0, -Math.PI / 2, 0, "YXZ"),
    size: [NOTE_BOARD.w, NOTE_BOARD.h],
    fill: 0.84,
    lift: 0.04,
    side: 0.08,
    maxDistance: 1.1,
  },
];

const MAX_FOV = 90;
/** Height (px) of the menu along the bottom edge, kept free of the object. */
const MENU = 100;
const rad = THREE.MathUtils.degToRad;

/** Camera pose in front of a stop for the given lens and window size (px). */
export function stopPose(stop: Stop, fov: number, width: number, height: number) {
  const aspect = width / height;
  /** share of the window height under the menu */
  const covered = Math.min(0.35, MENU / height);
  const q = new THREE.Quaternion().setFromEuler(stop.rotation);
  const t = Math.tan(rad(fov) / 2);
  const part = aspect < 1 ? stop.narrow : undefined;
  const [w, h] = part?.size ?? stop.size;
  const center = stop.center.clone();
  if (part) center.add(new THREE.Vector3(...part.offset, 0).applyQuaternion(q));
  /** distance × tan(fov / 2) needed to fit the face */
  const need = Math.max(h / (1 - covered), w / aspect) / 2 / stop.fill;
  const distance = Math.min(need / t, stop.maxDistance);
  const dir = new THREE.Vector3(stop.side, 0, 1).applyQuaternion(q);
  dir.y += stop.lift;
  dir.normalize();
  const position = center.addScaledVector(dir, distance);
  return {
    position,
    yaw: Math.atan2(dir.x, dir.z),
    // look a little lower, so the object sits in the middle of the space above the menu
    pitch: -Math.asin(dir.y) - Math.atan((covered * need) / distance),
    fov: Math.min(MAX_FOV, Math.max(fov, THREE.MathUtils.radToDeg(2 * Math.atan(need / distance)))),
  };
}
