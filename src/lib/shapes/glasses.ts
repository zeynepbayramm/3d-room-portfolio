import * as THREE from "three";
import { bendBack, sweep } from "../sweep";

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0);
const Y = V(0, 1);
const Z = V(0, 0, 1);
/** curve of the front, as x² per metre */
const BEND = 1.5;

/** Outline of the right lens: a soft "panto" shape, wider at the top than at the bottom. */
function lensOutline(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.9;
    const y = round(Math.sin(a));
    return V(0.0335 + round(Math.cos(a)) * 0.0235 * (1 + 0.07 * y), y * 0.0212);
  });
}

function lensGeometry() {
  const geo: THREE.BufferGeometry = new THREE.CircleGeometry(1, 40);
  const rim = lensOutline(40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  // the centre stands 1.4 mm proud, which gives the reflection its curve
  pos.setXYZ(0, 0.0335, 0, 0.0014);
  for (let i = 1; i < pos.count; i++) {
    const p = rim[(i - 1) % 40];
    pos.setXYZ(i, p.x, p.y, 0);
    const n = V((p.x - 0.0335) * 5, p.y * 5, 1).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return bendBack(geo, BEND);
}

export function glasses() {
  const flat = (path: THREE.Vector3[], o: Omit<Parameters<typeof sweep>[1], "normal">, normal = Z) => bendBack(sweep(path, { normal, ...o }), BEND);
  return {
    rim: flat(lensOutline(28), { closed: true, steps: 72, sides: 12, section: (t) => [0.0019, 0.00135 + 0.0004 * Math.max(0, Math.sin(t * Math.PI * 2))] }),
    bridge: flat([V(-0.0112, 0.0045), V(-0.0062, 0.0088), V(0, 0.0102), V(0.0062, 0.0088), V(0.0112, 0.0045)], { steps: 20, sides: 12, section: (t) => [0.0019, 0.0015 + 0.0009 * (2 * t - 1) ** 2] }),
    lens: lensGeometry(),
    // lug from the rim around the corner to the hinge
    lug: sweep([V(0.0555, 0.0115, -0.0046), V(0.0628, 0.012, -0.006), V(0.0672, 0.012, -0.0082), V(0.0682, 0.012, -0.0122)], { normal: Y, steps: 18, sides: 12, section: (t) => [0.0031 - 0.0006 * t, 0.0016] }),
    // temple: straight, then down behind the ear with a wider tip
    temple: sweep([V(0, 0.012, -0.0128), V(0, 0.0118, -0.05), V(0, 0.0108, -0.092), V(0, 0.0045, -0.112), V(0, -0.0085, -0.13), V(0, -0.0212, -0.143)], {
      normal: X,
      steps: 40,
      sides: 12,
      section: (t) => [0.00115 + 0.0002 * t, t < 0.6 ? 0.0024 - 0.0014 * t : 0.00156 + 0.0032 * (t - 0.6)],
    }),
  };
}
