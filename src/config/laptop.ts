import * as THREE from "three";
import { LAYOUT } from "./room";

/** The laptop on the desk. Metres; local +z points at the person sitting there. */
export const LAPTOP = {
  w: 0.3557,
  d: 0.2481,
  /** thickness of the base and the lid */
  base: 0.0118,
  lid: 0.0046,
  /** plan-view corner radius */
  corner: 0.0115,
  /** how far the lid leans back from upright (radians) */
  tilt: 0.3,
  /** visible screen, 16:10, and its corner radius */
  screen: { w: 0.3445, h: 0.2153, r: 0.0058, fromHinge: 0.0245 },
  /** the lid turns around this point */
  hinge: { y: 0.0132, z: -0.1175 },
  position: [LAYOUT.desk.x - 0.07, LAYOUT.desk.h + 0.004, LAYOUT.desk.z + 0.05] as [number, number, number],
  /** the room is towards -x */
  turn: -Math.PI / 2,
} as const;

/** height of the screen in front of the lid's front face */
export const SCREEN_LIFT = 0.0009;

/** Pose of the screen in the room: its centre, and a rotation whose local +z is the viewing direction. */
export const LAPTOP_SCREEN = (() => {
  const { screen, hinge, tilt, turn, position } = LAPTOP;
  const center = new THREE.Vector3(0, screen.fromHinge + screen.h / 2, SCREEN_LIFT)
    .applyEuler(new THREE.Euler(-tilt, 0, 0))
    .add(new THREE.Vector3(0, hinge.y, hinge.z))
    .applyEuler(new THREE.Euler(0, turn, 0))
    .add(new THREE.Vector3(...position));
  return { center, rotation: new THREE.Euler(-tilt, turn, 0, "YXZ"), size: [screen.w, screen.h] as [number, number] };
})();
