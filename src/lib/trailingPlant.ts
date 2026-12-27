import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mulberry32, range } from "./random";

/** Four scanned leaves in one 2×2 image, measured in 1/640 of its size: leaf tip, stem joint, half width, lobe length. */
const LEAVES = [
  { tip: [162, 5], base: [153, 205], half: 104, lobe: 110 },
  { tip: [495, 8], base: [475, 242], half: 100, lobe: 74 },
  { tip: [184, 330], base: [150, 541], half: 108, lobe: 92 },
  { tip: [466, 332], base: [482, 520], half: 104, lobe: 114 },
];

const NU = 4;
const NV = 6;

/** One curved leaf, joint at the origin, tip toward +y, upper face toward +z, length 1. */
function leafGeometry(k: number, droop: number, fold: number, twist: number) {
  const L = LEAVES[k];
  const ax = L.tip[0] - L.base[0];
  const ay = L.tip[1] - L.base[1];
  const len = Math.hypot(ax, ay);
  const ux = ax / len;
  const uy = ay / len;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= NV; j++) {
    const v = -L.lobe / len + (1 + L.lobe / len) * (j / NV);
    for (let i = 0; i <= NU; i++) {
      const u = (i / NU) * 2 - 1;
      const px = L.base[0] + ux * v * len - uy * u * L.half;
      const py = L.base[1] + uy * v * len + ux * u * L.half;
      uv.push(px / 640, 1 - py / 640);
      const x = (u * L.half) / len;
      const y = v < 0 ? v * 0.5 : v; // shorter lobes: rounder, heart-like leaf
      const z = Math.abs(u) * fold - droop * Math.max(0, v) ** 2 + (v < 0 ? v * 0.18 : 0) + Math.sin(v * 7 + u * 2) * 0.018 * Math.abs(u) + u * v * twist;
      pos.push(x, y, z);
    }
  }
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i;
      const b = a + NU + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export type TrailingPlantOpts = {
  /** pot rim radius; strands start inside it and spill over */
  rim: number;
  /** hanging length of each strand in metres */
  strands: number[];
  /** how far around the pot strands may fall, in radians to each side of +z (π = all around) */
  spread?: number;
  crown?: number;
  leafSize?: number;
  seed?: number;
};

/** Builds a whole hanging plant as two merged geometries (leaves, stems). Origin = soil surface, front = +z. */
export function trailingPlant({ rim, strands, spread = 1.2, crown = 20, leafSize = 0.085, seed = 1 }: TrailingPlantOpts) {
  const rnd = mulberry32(seed * 101 + 17);
  const leaves: THREE.BufferGeometry[] = [];
  const stems: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4();

  const addLeaf = (joint: THREE.Vector3, tipDir: THREE.Vector3, face: THREE.Vector3, size: number, young: number) => {
    const y = tipDir.clone().normalize();
    const x = new THREE.Vector3().crossVectors(y, face).normalize();
    const z = new THREE.Vector3().crossVectors(x, y).normalize();
    m.makeBasis(x, y, z).scale(new THREE.Vector3(size, size, size)).setPosition(joint);
    const g = leafGeometry(Math.floor(rnd() * 4), range(rnd, 0.12, 0.42), range(rnd, 0.05, 0.16), range(rnd, -0.12, 0.12));
    g.applyMatrix4(m);
    // natural variation: older leaves deeper, tips of the strands lighter and yellower
    const t = range(rnd, 0.72, 1.08);
    const col = new THREE.Color().setRGB(t * (1 + young * 0.35), t * (1 + young * 0.22), t * (1 - young * 0.05));
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(c, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    leaves.push(g);
  };
  const addStem = (pts: THREE.Vector3[], r: number, seg: number) => stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 5));

  // bushy crown
  for (let i = 0; i < crown; i++) {
    const front = spread < 3 ? range(rnd, -Math.PI * 0.75, Math.PI * 0.75) : range(rnd, -Math.PI, Math.PI);
    const out = new THREE.Vector3(Math.sin(front), 0, Math.cos(front));
    const reach = rim * range(rnd, 0.35, 1.35);
    const h = range(rnd, 0.03, 0.12) * (1.25 - reach / (rim * 2));
    const a = out.clone().multiplyScalar(rim * range(rnd, 0.05, 0.4));
    const c = out.clone().multiplyScalar(reach).add(new THREE.Vector3(0, h, 0));
    const b = a.clone().lerp(c, 0.45).add(new THREE.Vector3(0, h * 0.45, 0));
    addStem([a, b, c], 0.0014, 6);
    addLeaf(c, out.clone().multiplyScalar(0.8).add(new THREE.Vector3(range(rnd, -0.4, 0.4), range(rnd, -0.7, 0.05), range(rnd, -0.3, 0.3))), up.clone().addScaledVector(out, range(rnd, 0.3, 0.9)), leafSize * range(rnd, 0.75, 1.15), 0);
  }

  strands.forEach((len, si) => {
    const ang = spread >= 3 ? (si / strands.length) * Math.PI * 2 + range(rnd, -0.25, 0.25) : strands.length === 1 ? 0 : -spread + (2 * spread * si) / (strands.length - 1) + range(rnd, -0.12, 0.12);
    const out = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
    const side = new THREE.Vector3(out.z, 0, -out.x);
    const phase = rnd() * 6;
    const sway = range(rnd, 0.015, 0.035);
    const pts = [out.clone().multiplyScalar(rim * 0.35), out.clone().multiplyScalar(rim * 0.8).setY(0.03), out.clone().multiplyScalar(rim + 0.016).setY(0.008)];
    const n = Math.max(4, Math.round(len / 0.07));
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      pts.push(
        out
          .clone()
          .multiplyScalar(rim + 0.022 + Math.sin(u * 3 + phase) * 0.008 + (i === n ? 0.02 : 0))
          .addScaledVector(side, Math.sin(u * len * 9 + phase) * sway * Math.min(1, u * 2))
          .setY(-u * len + (i === n ? 0.02 : 0))
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    stems.push(new THREE.TubeGeometry(curve, n * 3 + 8, 0.0021, 5));
    const total = curve.getLength();
    let d = 0.03 + rnd() * 0.02;
    let s = rnd() > 0.5 ? 1 : -1;
    while (d < total) {
      const u = d / total;
      const p = curve.getPointAt(u);
      const young = Math.max(0, (u - 0.7) / 0.3);
      const size = leafSize * (1 - 0.5 * young) * range(rnd, 0.72, 1.12);
      const pet = size * range(rnd, 0.35, 0.65);
      const dir = side.clone().multiplyScalar(s * range(rnd, 0.35, 1)).addScaledVector(out, range(rnd, 0.45, 1)).normalize();
      const joint = p.clone().addScaledVector(dir, pet).add(new THREE.Vector3(0, pet * range(rnd, 0.15, 0.55), 0));
      addStem([p, p.clone().lerp(joint, 0.5).add(new THREE.Vector3(0, pet * 0.22, 0)), joint], 0.0011, 4);
      const tip = dir.clone().multiplyScalar(range(rnd, 0.25, 0.75)).add(new THREE.Vector3(0, -1, 0));
      const face = out.clone().multiplyScalar(range(rnd, 0.8, 1.2)).addScaledVector(side, s * range(rnd, 0, 0.6)).add(new THREE.Vector3(0, range(rnd, 0.3, 0.8), 0));
      addLeaf(joint, tip, face, size, young);
      s = -s;
      d += range(rnd, 0.026, 0.046) * (1 + young * 0.2);
    }
  });

  return { leaves: mergeGeometries(leaves)!, stems: mergeGeometries(stems)! };
}
