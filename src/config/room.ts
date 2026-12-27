/**
 * Single source of truth for room dimensions, furniture footprints and
 * review viewpoints. All units are meters. Origin = floor center.
 *   x: left wall (-) → right wall (+)
 *   y: floor (0) → ceiling (+)
 *   z: back wall (-) → front wall / door (+)
 */
export const ROOM = {
  width: 3.6,
  depth: 4.4,
  height: 2.7,
  get halfW() {
    return this.width / 2;
  },
  get halfD() {
    return this.depth / 2;
  },
} as const;

export const HW = ROOM.width / 2; // 1.8
export const HD = ROOM.depth / 2; // 2.2
export const H = ROOM.height; // 2.7

/** Window opening on the left wall (z-range, sill/top heights). */
export const WINDOW = { zMin: 0.2, zMax: 1.3, sill: 0.8, top: 2.28 };

/** Door opening on the front wall (x-range, height). */
export const DOOR = { xMin: 0.76, xMax: 1.6, height: 2.1 };

/** Furniture placement (centers & sizes). */
export const LAYOUT = {
  bed: { x: -0.92, z: -1.12, w: 1.5, l: 2.02 },
  nightstand: { x: 0.18, z: -1.97, w: 0.42, d: 0.4, h: 0.56 },
  bookshelf: { x: 0.86, z: -2.04, w: 0.86, d: 0.32, h: 2.0 },
  desk: { x: 1.45, z: -0.95, w: 0.66, l: 1.7, h: 0.75 },
  chair: { x: 0.8, z: -0.88, rot: Math.PI / 2 - 0.3 },
  lowShelf: { x: 1.6, z: 0.35, w: 0.38, l: 0.76, h: 0.78 },
  /** against the front wall, left of the door (l runs along x) */
  dresser: { x: -0.96, z: 1.97, w: 0.44, l: 0.96, h: 0.82 },
  /** low bench under the window, between the curtains (w runs along z) */
  console: { x: -1.58, z: 0.725, w: 0.67, d: 0.4, h: 0.44 },
  rug: { x: 0.32, z: 0.3, w: 1.9, l: 1.7 },
  windowPlant: { x: -1.42, z: 1.36 },
} as const;

/**
 * Axis-aligned obstacles used by the walking camera so the visitor can
 * never pass through furniture. [xMin, xMax, zMin, zMax]
 */
export const OBSTACLES: [number, number, number, number][] = [
  [-1.8, -0.08, -2.2, -0.02], // bed
  [-0.05, 0.41, -2.2, -1.76], // nightstand
  [0.41, 1.31, -2.2, -1.86], // bookshelf
  [1.1, 1.8, -2.2, -0.08], // desk + corner plant
  [0.54, 1.12, -1.18, -0.58], // chair
  [1.4, 1.8, -0.05, 0.75], // low shelf
  [-1.8, -1.36, 0.18, 1.06], // window bench
  [-1.8, -1.12, 1.06, 1.66], // window plant
  [-1.46, -0.46, 1.74, 2.2], // dresser
];

export type Viewpoint = {
  id: string;
  label: string;
  position: [number, number, number];
  /** yaw (radians, 0 = looking toward back wall / -z) */
  yaw: number;
  pitch: number;
};

export const EYE_HEIGHT = 1.58;

export const VIEWPOINTS: Viewpoint[] = [
  { id: "main", label: "Room", position: [0.1, EYE_HEIGHT, 1.88], yaw: 0.02, pitch: -0.2 },
  /** seen when stepping back from something on the desk */
  { id: "desk", label: "Desk", position: [0.12, EYE_HEIGHT, 0.3], yaw: -0.95, pitch: -0.3 },
  { id: "bed", label: "Bed", position: [0.2, 1.45, -0.2], yaw: 0.58, pitch: -0.36 },
];

/** Entrance: visitor steps in from the doorway and turns to face the room. */
export const ENTRANCE_START: Viewpoint = {
  id: "entrance",
  label: "Entrance",
  position: [1.18, EYE_HEIGHT + 0.04, 2.1],
  yaw: 0.9,
  pitch: -0.05,
};
