import * as THREE from "three";
import { LAYOUT } from "@/config/room";
import { PHONE } from "@/config/stops";
import { roundedOutline, roundedPlane } from "../geometry";
import { sweep } from "../sweep";

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0);
const Z = V(0, 0, 1);

const { w, h, d, lean } = PHONE;
const CORNER = 0.0112;
/** half thickness of the metal frame */
const RIM = 0.0014;

/** Point beside the phone in the stand's upright frame: `up` along its back, `out` towards the viewer. */
const beside = (up: number, out: number) => V(0, PHONE.y - LAYOUT.desk.h + up * Math.cos(lean) + out * Math.sin(lean), out * Math.cos(lean) - up * Math.sin(lean));

/** Body, keys and bent metal stand of the desk phone. */
export function phone() {
  const key = (length: number) => sweep([V(0, -length / 2), V(0, 0), V(0, length / 2)], { normal: Z, steps: 6, sides: 12, square: 4, section: () => [0.0014, 0.0007] });
  const back = -d / 2 - 0.0016;
  const foot = -h / 2 - 0.0016;
  return {
    frame: sweep(roundedOutline(w - RIM * 2, h - RIM * 2, CORNER - RIM, 7).map((p) => V(p.x, p.y)), { normal: Z, closed: true, steps: 120, sides: 16, square: 4.5, section: () => [d / 2, RIM] }),
    face: roundedPlane(w - RIM * 2, h - RIM * 2, CORNER - RIM),
    long: key(0.0155),
    short: key(0.0098),
    // one bent sheet of metal: rest, round the front, foot
    stand: sweep([beside(0.026, back), beside(0, back), beside(-0.034, back), beside(-0.062, back), V(0, 0.0165, 0.0205), V(0, 0.0075, 0.0212), V(0, 0.0024, 0.0145), V(0, 0.0015, 0.004), V(0, 0.0015, -0.022), V(0, 0.0015, -0.05)], {
      normal: X,
      steps: 64,
      sides: 20,
      square: 7,
      section: (t) => [0.021 + 0.011 * t * t, 0.0014],
    }),
    ledge: sweep([beside(foot, back), beside(foot, 0), beside(foot, d / 2 + 0.0008), beside(foot + 0.0012, d / 2 + 0.0024), beside(foot + 0.0042, d / 2 + 0.0026)], { normal: X, steps: 24, sides: 16, square: 6, section: () => [0.0145, 0.0012] }),
  };
}
