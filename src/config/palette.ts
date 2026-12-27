import * as THREE from "three";

/** Airy palette shared by every object in the room: warm white, with pastel pink on the bed wall and the textiles. */
export const C = {
  wall: "#f3efea",
  /** wall behind the bed */
  wallBlush: "#f5dcd5",
  trim: "#f6f5f2",
  ceiling: "#f5f4f1",
  lacquer: "#efede8",
  ceramic: "#f6f4ef",
  linen: "#f3f1ec",
  cotton: "#f6f1e6",
  /** white pillow */
  snow: "#f6f5f3",
  cream: "#efe9dd",
  sage: "#b9c7b4",
  sky: "#bdd0de",
  /** pinks, from pale to dusty */
  petal: "#f5ddd8",
  blush: "#efcbc6",
  rose: "#e2aaa8",
  lilac: "#d6cfda",
  brass: "#cdb583",
  steel: "#c9cbcd",
  soil: "#4a3b30",
  ink: "#23211f",
  /** lamps glow neutral white, only a hint of warmth */
  lamp: "#fff3e2",
} as const;

/**
 * The scanned oak is dark brown. These factors (linear, above 1) lift it to pale,
 * white-washed oak while the real grain stays visible.
 */
export const OAK_TINT = {
  oak: new THREE.Color().setRGB(1.45, 1.75, 2.3),
  light: new THREE.Color().setRGB(1.65, 2.05, 2.8),
} as const;
export const FLOOR_TINT = new THREE.Color().setRGB(1.5, 1.8, 2.3);
