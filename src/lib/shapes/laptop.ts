import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAPTOP } from "@/config/laptop";

const { w: W, d: D, corner } = LAPTOP;

type Corners = [tl: number, tr: number, br: number, bl: number];

/** Rounded rectangle around the origin. */
function plate(w: number, h: number, r: number | Corners) {
  const [tl, tr, br, bl] = typeof r === "number" ? [r, r, r, r] : r;
  const x = w / 2;
  const y = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-x + bl, -y);
  s.lineTo(x - br, -y);
  if (br) s.absarc(x - br, -y + br, br, -Math.PI / 2, 0, false);
  s.lineTo(x, y - tr);
  if (tr) s.absarc(x - tr, y - tr, tr, 0, Math.PI / 2, false);
  s.lineTo(-x + tl, y);
  if (tl) s.absarc(-x + tl, y - tl, tl, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + bl);
  if (bl) s.absarc(-x + bl, -y + bl, bl, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Flat face whose texture fills it from edge to edge. */
function face(w: number, h: number, r: number | Corners) {
  const g = new THREE.ShapeGeometry(plate(w, h, r), 10);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

/** Milled plate with softly broken edges, lying in the xy plane, from z = -t to 0. */
function slab(w: number, h: number, t: number, r: number, edge: number) {
  const g = new THREE.ExtrudeGeometry(plate(w - edge * 2, h - edge * 2, r - edge), {
    depth: t - edge * 2,
    bevelThickness: edge,
    bevelSize: edge,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, -t + edge);
  return g;
}

/** Key widths in units, and their labels: US layout. "|" splits an upper and a lower sign. */
export const ROWS: [string, number][][] = [
  [["esc", 1.5], ...Array.from({ length: 12 }, (_, i): [string, number] => [`F${i + 1}`, 1]), ["", 1]],
  [..."~|` !|1 @|2 #|3 $|4 %|5 ^|6 &|7 *|8 (|9 )|0 _|- +|=".split(" ").map((k): [string, number] => [k, 1]), ["delete", 1.5]],
  [["tab", 1.5], ..."QWERTYUIOP".split("").map((k): [string, number] => [k, 1]), ["{|[", 1], ["}|]", 1], ["\\", 1]],
  [["caps lock", 1.75], ..."ASDFGHJKL".split("").map((k): [string, number] => [k, 1]), [":|;", 1], [`"|'`, 1], ["return", 1.75]],
  [["shift", 2.25], ..."ZXCVBNM".split("").map((k): [string, number] => [k, 1]), ["<|,", 1], [">|.", 1], ["?|/", 1], ["shift", 2.25]],
  [["fn", 1], ["ctrl", 1], ["alt", 1], ["cmd", 1.25], ["", 5], ["cmd", 1.25], ["alt", 1], ["◀", 1], ["▲|▼", 1], ["▶", 1]],
];
export const UNITS = 14.5;
const PITCH = 0.0188;
export const KEYS = { w: UNITS * PITCH, d: ROWS.length * PITCH, z: -0.052 };
const GAP = 0.0028;

export function eachKey(fn: (label: string, x: number, row: number, units: number) => void) {
  ROWS.forEach((row, r) => {
    let x = 0;
    for (const [label, units] of row) {
      fn(label, x, r, units);
      x += units;
    }
  });
}

/** All keys as one mesh; their tops share one picture with the labels. */
function keysGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  eachKey((_, x, r, units) => {
    const g = new RoundedBoxGeometry(units * PITCH - GAP, 0.0022, PITCH - GAP, 1, 0.0009);
    g.translate((x + units / 2) * PITCH - KEYS.w / 2, 0, (r + 0.5) * PITCH - KEYS.d / 2);
    parts.push(g);
  });
  const g = mergeGeometries(parts)!;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / KEYS.w + 0.5, 0.5 - p.getZ(i) / KEYS.d);
  return g;
}

export const TRACKPAD = { w: 0.158, d: 0.097, z: 0.0675 };

/** The metal, glass and keys of the laptop. */
export function laptop() {
  const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2);
  return {
    base: flat(slab(W, D, LAPTOP.base, corner, 0.0016)),
    deck: flat(face(W - 0.0034, D - 0.0034, corner - 0.0017)),
    well: flat(face(KEYS.w + 0.0036, KEYS.d + 0.0036, 0.0035)),
    keys: keysGeometry(),
    padEdge: flat(face(TRACKPAD.w + 0.0009, TRACKPAD.d + 0.0009, 0.0047)),
    pad: flat(face(TRACKPAD.w, TRACKPAD.d, 0.0042)),
    lid: slab(W, D, LAPTOP.lid, corner, 0.0013),
    glass: face(W - 0.0024, D - 0.0024, corner - 0.001),
    display: face(LAPTOP.screen.w, LAPTOP.screen.h, [LAPTOP.screen.r, LAPTOP.screen.r, 0, 0]),
  };
}
