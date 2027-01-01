import * as THREE from "three";
import { sweep } from "../sweep";

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0);
const Z = V(0, 0, 1);

/** Band: the upper half of an ellipse with its top at y = 0. */
export const BAND = { a: 0.075, b: 0.083 };
export const arch = (inset: number, reach: number) =>
  Array.from({ length: 21 }, (_, i) => {
    const t = (i / 10 - 1) * reach;
    return V(Math.sin(t) * (BAND.a - inset), Math.cos(t) * (BAND.b - inset) - BAND.b);
  });

/** Ear cups are a little taller than wide. */
export const TALL = 1.17;
const YOKE = 0.0405;

export function headphones() {
  /** Turned part from [radius, height] pairs in mm, listed from the outside of the cup inwards. */
  const turned = (points: [number, number][]) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([r, h]) => new THREE.Vector2(r / 1000, h / 1000))).getPoints(points.length * 2).reverse(), 48);
  const cushion = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
    return new THREE.Vector2(0.0268 + round(Math.cos(a)) * 0.0102, -0.0172 + round(Math.sin(a)) * 0.0096);
  });
  const cushionGeo = new THREE.LatheGeometry(cushion, 56);
  const uv = cushionGeo.attributes.uv as THREE.BufferAttribute;
  // cloth coordinates in metres, with a finer weave than the bedding
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.17 * 2.5, uv.getY(i) * 0.062 * 2.5);
  return {
    band: sweep(arch(0, 1.56), { normal: Z, steps: 72, sides: 16, square: 4, section: (t) => [0.0085 + 0.0045 * Math.sin(t * Math.PI), 0.0019] }),
    pad: sweep(arch(0.0062, 0.98), { normal: Z, steps: 48, sides: 18, square: 2.6, texSize: 0.4, section: (t) => [0.0078 + 0.0042 * Math.sin(t * Math.PI), 0.0022 + 0.0032 * Math.sin(t * Math.PI) ** 0.6] }),
    // metal arm that slides out of the band
    arm: sweep([V(0, 0.012), V(0, 0), V(-0.0004, -0.012), V(-0.0022, -0.021)], { normal: Z, steps: 14, sides: 12, square: 4, section: () => [0.0052, 0.0011] }),
    sleeve: sweep([V(0, 0.009), V(0, 0.002), V(0, -0.004)], { normal: Z, steps: 8, sides: 16, square: 4, section: () => [0.0094, 0.0029] }),
    // fork around the cup
    yoke: sweep(
      Array.from({ length: 17 }, (_, i) => {
        const a = -0.12 + (i / 16) * (Math.PI + 0.24);
        return V(0, Math.sin(a) * (YOKE * TALL - 0.0006), Math.cos(a) * YOKE);
      }),
      { normal: X, steps: 48, sides: 12, square: 3.5, section: (t) => [0.0034 + 0.0012 * Math.sin(t * Math.PI), 0.0012] }
    ),
    shell: turned([[0.01, 13.2], [12, 13.2], [20, 13.1], [21.6, 13.6], [23.4, 14.3], [27, 13.7], [31.4, 11.4], [34.6, 7.4], [36, 2.6], [36, -2.4], [35.4, -4.6]]),
    lip: turned([[35.4, -4.6], [33.8, -5], [33.6, -6.4], [34.6, -7], [34.6, -8.2], [30, -8.6]]),
    cushion: cushionGeo,
    hook: sweep([V(0, 0, -0.07), V(0, 0, -0.03), V(0, -0.0004, 0.005), V(0, 0.0012, 0.0155), V(0, 0.0072, 0.0205), V(0, 0.0135, 0.0212)], { normal: X, steps: 30, sides: 12, square: 2, section: () => [0.0026, 0.0026] }),
  };
}
