import * as THREE from "three";
import { makeNoise2D, mulberry32 } from "./random";

/** One stuffed part: an ellipsoid with its own fur. Metres; the bear sits on y = 0 and faces +z. */
type Part = {
  at: [number, number, number];
  size: [number, number, number];
  turn?: [number, number, number];
  fur: "body" | "pale";
  /** length of the pile in metres */
  pile: number;
  /** belongs to the arm that waves */
  arm?: boolean;
};

const both = (f: (s: number) => Part[]) => [...f(-1), ...f(1)];

const PARTS: Part[] = [
  // round tummy, a little narrower at the shoulders
  { at: [0, 0.128, 0], size: [0.128, 0.128, 0.112], fur: "body", pile: 0.015 },
  { at: [0, 0.215, -0.004], size: [0.1, 0.085, 0.086], fur: "body", pile: 0.015 },
  // wide head with full cheeks
  { at: [0, 0.352, 0.012], size: [0.118, 0.106, 0.1], fur: "body", pile: 0.015 },
  { at: [0, 0.322, 0.03], size: [0.112, 0.07, 0.085], fur: "body", pile: 0.014 },
  { at: [0, 0.322, 0.112], size: [0.05, 0.039, 0.036], fur: "pale", pile: 0.008 },
  ...both((s) => [
    { at: [s * 0.092, 0.446, 0], size: [0.043, 0.043, 0.023], turn: [0, s * 0.25, s * -0.35], fur: "body", pile: 0.012 },
    { at: [s * 0.09, 0.442, 0.017], size: [0.025, 0.025, 0.011], turn: [0, s * 0.25, s * -0.35], fur: "pale", pile: 0.007 },
    // arms hang down and rest on the lap
    { at: [s * 0.132, 0.178, 0.038], size: [0.043, 0.09, 0.044], turn: [-0.5, 0, s * 0.42], fur: "body", pile: 0.014, arm: s > 0 },
    { at: [s * 0.158, 0.112, 0.078], size: [0.043, 0.042, 0.043], fur: "body", pile: 0.013, arm: s > 0 },
    // legs stretched out, feet up
    { at: [s * 0.093, 0.056, 0.112], size: [0.057, 0.055, 0.1], turn: [0, s * 0.32, 0], fur: "body", pile: 0.014 },
    { at: [s * 0.124, 0.066, 0.2], size: [0.052, 0.063, 0.036], turn: [-0.12, s * 0.32, 0], fur: "body", pile: 0.012 },
    { at: [s * 0.1335, 0.066, 0.2285], size: [0.034, 0.043, 0.012], turn: [-0.12, s * 0.32, 0], fur: "pale", pile: 0.005 },
  ] as Part[]),
];

const COLOR = { body: new THREE.Color("#d8b994"), pale: new THREE.Color("#ecd9be") };
/** where the waving arm joins the body */
export const SHOULDER = new THREE.Vector3(0.1, 0.245, 0.012);
/** how far a tuft may point backwards (cosine) and still be made */
const BACK = -0.45;
/** tufts per square metre */
const DENSITY = 42000;

type Solid = Part & { m: THREE.Matrix4; inv: THREE.Matrix4 };
const solid = (p: Part): Solid => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.turn ?? [0, 0, 0]))), new THREE.Vector3(...p.size));
  return { ...p, m, inv: m.clone().invert() };
};

/** A single curl of pile: bent, pointed, lit like the surface it grows from. */
function tuftGeometry() {
  const cone = new THREE.ConeGeometry(0.34, 1, 3, 2, true).translate(0, 0.5, 0);
  // the cone's upper row holds one empty triangle per side
  const corners = cone.index!.array;
  const full: number[] = [];
  const [a, b, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < corners.length; i += 3) {
    [a, b, d].forEach((v, k) => v.fromBufferAttribute(cone.attributes.position, corners[i + k]));
    if (b.sub(a).cross(d.sub(a)).lengthSq() > 1e-9) full.push(corners[i], corners[i + 1], corners[i + 2]);
  }
  const g = cone.setIndex(full).toNonIndexed();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i), y, p.getZ(i) + y * y * 0.45);
    const v = new THREE.Vector3(n.getX(i) * 0.45, 1, n.getZ(i) * 0.45).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    c.fill(0.66 + 0.46 * y, i * 3, i * 3 + 3); // shadow between the curls
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}

/** One matrix (16 numbers) and one colour (3) per curl, as an instanced mesh wants them. */
export type Pelt = { matrices: Float32Array<ArrayBuffer>; colors: Float32Array<ArrayBuffer> };
type Curls = { matrices: THREE.Matrix4[]; colors: THREE.Color[] };
const curls = (): Curls => ({ matrices: [], colors: [] });
function flat({ matrices, colors }: Curls): Pelt {
  const out = { matrices: new Float32Array(matrices.length * 16), colors: new Float32Array(colors.length * 3) };
  matrices.forEach((m, i) => m.toArray(out.matrices, i * 16));
  colors.forEach((c, i) => c.toArray(out.colors, i * 3));
  return out;
}

/** Stuffed body plus thousands of short curls. Generated, nothing to download. */
export function teddyBear() {
  const rnd = mulberry32(11);
  const noise = makeNoise2D(5);
  const solids = PARTS.map(solid);
  const bodies = solids.map((s) => ({ geometry: new THREE.SphereGeometry(1, 28, 20).applyMatrix4(s.m), fur: s.fur, arm: !!s.arm }));

  // the waving arm has its own fur, and what it covers at rest is furred too
  const fur = { still: curls(), arm: curls() };
  const u = new THREE.Vector3();
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const n = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (const s of solids) {
    const [a, b, c] = s.size;
    const area = 4 * Math.PI * Math.pow((Math.pow(a * b, 1.6) + Math.pow(a * c, 1.6) + Math.pow(b * c, 1.6)) / 3, 1 / 1.6);
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(s.m);
    const biggest = Math.max(a * b, a * c, b * c);
    const dense = s.fur === "pale" ? 2.2 : 1;
    for (let left = Math.round(area * DENSITY * dense); left > 0; ) {
      const h = rnd() * 2 - 1;
      const t = rnd() * Math.PI * 2;
      u.set(Math.sqrt(1 - h * h) * Math.cos(t), h, Math.sqrt(1 - h * h) * Math.sin(t));
      // even spread over the ellipsoid, not over the sphere it is stretched from
      if (rnd() > Math.hypot(u.x * b * c, u.y * a * c, u.z * a * b) / biggest) continue;
      left--;
      p.copy(u).applyMatrix4(s.m);
      if (p.y < 0.006) continue;
      n.copy(u).applyMatrix3(normalMatrix).normalize();
      // the back leans on the pillows and is never seen
      if (n.z < BACK && !s.arm) continue;
      if (solids.some((o) => o !== s && !!o.arm === !!s.arm && q.copy(p).applyMatrix4(o.inv).lengthSq() < 0.96)) continue;
      const w1 = noise(p.x * 55 + p.z * 31, p.y * 55);
      const w2 = noise(p.y * 47 + 9, p.z * 52 - p.x * 38);
      dir.set(n.x + w1 * 0.75, n.y - 0.35 + w2 * 0.6, n.z + (w1 - w2) * 0.4).normalize();
      if (dir.dot(n) < 0.35) dir.addScaledVector(n, 0.6).normalize();
      const len = s.pile * (0.75 + rnd() * 0.5);
      const spin = new THREE.Quaternion().setFromAxisAngle(up, rnd() * 6.283);
      const { matrices, colors } = s.arm ? fur.arm : fur.still;
      matrices.push(new THREE.Matrix4().compose(p.clone().addScaledVector(n, -0.002), new THREE.Quaternion().setFromUnitVectors(up, dir).multiply(spin), new THREE.Vector3(len * 0.95, len, len * 0.95)));
      colors.push(COLOR[s.fur].clone().multiplyScalar(0.93 + rnd() * 0.12 + w1 * 0.06));
    }
  }
  // mixed, so that the first part of the list is an even, thinner coat
  for (const { matrices: x, colors: c } of [fur.still, fur.arm])
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
      [c[i], c[j]] = [c[j], c[i]];
    }
  return { bodies, tuft: tuftGeometry(), fur: { still: flat(fur.still), arm: flat(fur.arm) } };
}

/** Half of a tied ribbon: narrow at the knot, full at the end, with gathers. */
export function bowLoop(side: number, w = 0.062, h = 0.05) {
  const g = new THREE.SphereGeometry(1, 28, 18);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getX(i) + 1) / 2; // 0 at the knot
    const y = p.getY(i) * (h / 2) * (0.3 + 0.75 * Math.pow(t, 0.8));
    const gather = Math.sin(p.getY(i) * 7) * 0.0028 * (1 - t);
    p.setXYZ(i, side * t * w, y - t * t * 0.006, p.getZ(i) * (0.006 + 0.009 * Math.sin(t * Math.PI * 0.8)) + gather + t * 0.004);
    uv.setXY(i, t * w, y);
  }
  if (side < 0) {
    const idx = g.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      idx.setX(i, idx.getX(i + 1));
      idx.setX(i + 1, a);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Rescales a shape's 0–1 texture coordinates to metres, so the check keeps its size. */
export function inMetres(g: THREE.BufferGeometry, w: number, h: number) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  return g;
}

/** Hanging end of the ribbon, cut at a slant. */
export function bowTail(side: number, w = 0.03, l = 0.085) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 14);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i);
    const x = p.getX(i) * w * (0.45 + 0.6 * t);
    const y = -t * (l + side * p.getX(i) * 0.02);
    p.setXYZ(i, x + side * t * 0.026, y, 0.004 + Math.sin(t * 3.4) * 0.011 + Math.sin(p.getX(i) * 7) * 0.002);
    uv.setXY(i, x, y);
  }
  g.computeVertexNormals();
  return g;
}
