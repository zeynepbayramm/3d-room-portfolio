import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * A vase of pink peonies, generated here (no download) and merged by finish.
 * Metres; origin = foot of the vase, front = +z.
 */
type V3 = [number, number, number];
type At = { p?: V3; r?: V3; s?: V3 | number };

class Builder {
  parts: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, color: string, { p = [0, 0, 0], r = [0, 0, 0], s = 1 }: At = {}, dark?: (x: number, y: number, z: number) => number) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const n = g.attributes.position.count;
    const c = new THREE.Color(color);
    const col = new Float32Array(n * 3);
    const pos = g.attributes.position;
    for (let i = 0; i < n; i++) {
      const k = dark ? dark(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1;
      col[i * 3] = c.r * k;
      col[i * 3 + 1] = c.g * k;
      col[i * 3 + 2] = c.b * k;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.deleteAttribute("uv");
    const scale = typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), scale));
    this.parts.push(g);
    return this;
  }
  /** adds an already coloured geometry */
  push(g: THREE.BufferGeometry) {
    this.parts.push(g);
  }
  build() {
    return mergeGeometries(this.parts)!;
  }
}

/** Cupped petal, base at the origin, growing along +y, hollow side toward +z. */
function petal(w: number, h: number, cup: number) {
  const g = new THREE.PlaneGeometry(1, 1, 4, 4);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    const half = (w / 2) * Math.sin(Math.PI * (0.16 + 0.68 * v)) ** 0.8;
    const notch = v > 0.9 ? Math.cos(u * 4) * 0.03 * h : 0;
    p.setXYZ(i, u * half, h * v - Math.abs(u) ** 2 * h * 0.12 * v + notch, cup * (u * u * 0.55 + Math.sin(v * Math.PI * 0.85) * -0.75));
  }
  g.computeVertexNormals();
  return g;
}
/** Petal cut from a bowl of radius r: hugs the ball of the flower and closes over it. */
function bowlPetal(r: number, reach: number, half: number, flare: number) {
  const nu = 6;
  const nv = 7;
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    const phi = v * reach * (1 - 0.13 * u * u);
    const a = u * half * 1.12 * Math.sin(Math.PI * (0.16 + 0.72 * v)) ** 0.6; // narrows to a rounded top
    const rad = r * (1 + flare * Math.max(0, v - 0.7) ** 2 + 0.025 * Math.sin(u * 4 + v * 3) * v);
    p.setXYZ(i, Math.sin(a) * Math.sin(phi) * rad, r - Math.cos(phi) * rad, Math.cos(a) * Math.sin(phi) * rad);
  }
  g.computeVertexNormals();
  return g;
}
function peony(b: Builder, open: number, tint: string) {
  // n petals, bowl radius, how far they close over (PI = shut), half width, outward flare
  const rings: [number, number, number, number, number][] = [
    [4, 0.011, 2.75, 1.0, 0],
    [5, 0.0165, 2.5, 0.85, 0],
    [5, 0.0215, 2.25, 0.85, 0.2],
    [6, 0.026, 2.0, 0.75, 0.6],
    [6, 0.03, 1.72, 0.78, 1.6],
  ];
  rings.forEach(([n, r, reach, half, flare], ri) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + ri * 0.41) / n) * Math.PI * 2 + Math.sin(i * 3.7 + ri) * 0.1;
      const top = r * 1.9;
      b.add(bowlPetal(r * (1 + (i % 2) * 0.05), reach - (ri > 1 ? (open - 0.75) * 0.6 : 0), half, flare), tint, { r: [0, a, 0] }, (_x, y) => 0.8 + 0.06 * ri * 0.5 + THREE.MathUtils.clamp(y / top, 0, 1) * 0.22);
    }
  });
}

const VASE_H = 0.21;
function bouquet(petals: Builder, green: Builder) {
  // [x, y above the vase rim, z, tilt sideways, tilt forward, size]
  const heads: [number, number, number, number, number, number][] = [
    [-0.125, 0.0, 0.03, 0.95, 0.7, 1.05],
    [-0.075, 0.03, 0.055, 0.5, 1.0, 1.1],
    [-0.085, 0.085, 0.02, 0.55, 0.7, 1.15],
    [-0.02, 0.09, 0.05, 0.1, 1.0, 1.05],
    [0.035, 0.05, 0.06, -0.3, 1.05, 1.15],
    [0.02, 0.125, 0.01, -0.1, 0.5, 1.1],
    [-0.035, 0.14, -0.01, 0.2, 0.3, 1.0],
    [0.095, 0.02, 0.045, -0.7, 0.85, 1.1],
    [0.085, 0.09, 0.015, -0.6, 0.6, 1.05],
    [0.14, 0.055, 0.01, -1.0, 0.45, 1.1],
    [0.07, 0.15, -0.015, -0.4, 0.2, 0.95],
    [-0.13, 0.055, -0.015, 1.0, 0.3, 0.95],
  ];
  const tints = ["#fbe3e1", "#fdeeea", "#f8d8d7"];
  heads.forEach(([x, y, z, side, fwd, size], i) => {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(side) * 0.9, 1 - fwd * 0.45, Math.sin(fwd)).normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    const one = new Builder();
    peony(one, 0.75 + (i % 4) * 0.14, tints[i % 3]);
    const g = one.build();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, VASE_H + 0.04 + y, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(size, size, size).multiplyScalar(1.42)));
    petals.push(g);
    const top = new THREE.Vector3(x, VASE_H + 0.038 + y, z);
    const stem = new THREE.CatmullRomCurve3([new THREE.Vector3(x * -0.12, 0.014, z * 0.1), new THREE.Vector3(x * 0.25, VASE_H - 0.02, z * 0.25), top]);
    green.add(new THREE.TubeGeometry(stem, 10, 0.0022, 5), "#7f9668");
    if (i % 2 === 0) {
      const leaf = petal(0.03, 0.075, 0.006);
      green.add(leaf, "#70895c", { p: [x * 0.6, VASE_H + 0.02 + y * 0.5, z * 0.6 + 0.01], r: [0.9, 0, x > 0 ? -1.2 : 1.2] });
    }
  });
}

/** Outline of the glass vase: heavy foot, slim waist, open rim. */
export const vaseProfile = [[0.0, 0.006], [0.036, 0.006], [0.038, 0], [0.044, 0.01], [0.046, 0.05], [0.04, 0.12], [0.036, 0.16], [0.043, 0.19], [0.054, VASE_H]];

export function peonies() {
  const petals = new Builder();
  const green = new Builder();
  bouquet(petals, green);
  return { petals: petals.build(), green: green.build() };
}
