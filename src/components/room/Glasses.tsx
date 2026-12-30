"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { bendBack, sweep } from "@/lib/sweep";
import { Mat } from "./materials";
import SoftShadow from "./SoftShadow";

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

function parts() {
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

/** Seen from above: the lens rims touch down in the middle, the temples only at their tips. */
const SHADOW = [1, -1].flatMap((s) => [
  { points: [[s * 0.014, 0], [s * 0.034, -0.002], [s * 0.054, -0.004]] as [number, number][], width: 0.004, blur: 0.004, alpha: 0.6 },
  { points: [[s * 0.026, -0.001], [s * 0.041, -0.002]] as [number, number][], width: 0.0025, blur: 0.0015, alpha: 0.85 },
  { points: [[s * 0.066, -0.012], [s * 0.063, -0.09]] as [number, number][], width: 0.003, blur: 0.007, alpha: 0.4 },
  { points: [[s * 0.063, -0.09], [s * 0.061, -0.143]] as [number, number][], width: 0.003, blur: 0.003, alpha: 0.7 },
]);

/** Reading glasses in tortoiseshell acetate, open. Stand on y = 0 and face local +z; the temples reach back to z = -0.145. */
export default function Glasses(props: ThreeElements["group"]) {
  const g = useMemo(parts, []);
  return (
    <group userData={{ fine: true }} {...props}>
      <SoftShadow size={0.22} lines={SHADOW} position={[0, 0.0006, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <group position={[0, 0.0238, 0]}>
        <mesh geometry={g.bridge} castShadow>
          <Mat m="tortoise" />
        </mesh>
        {[1, -1].map((s) => (
          <group key={s} scale={[s, 1, 1]}>
            <mesh geometry={g.rim} castShadow>
              <Mat m="tortoise" />
            </mesh>
            <mesh geometry={g.lens}>
              <Mat m="lens" />
            </mesh>
            <mesh geometry={g.lug} castShadow>
              <Mat m="tortoise" />
            </mesh>
            {/* nose pad */}
            <mesh position={[0.0098, -0.0052, -0.0032]} rotation={[0.25, 0.75, 0.32]} scale={[0.0014, 0.0058, 0.0032]}>
              <sphereGeometry args={[1, 12, 10]} />
              <Mat m="tortoise" />
            </mesh>
            {/* rivet on the front, hinge behind it */}
            <mesh position={[0.0615, 0.012, -0.0041]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.0008, 0.0008, 0.0007, 10]} />
              <Mat m="brass" />
            </mesh>
            <mesh position={[0.0664, 0.012, -0.0126]}>
              <boxGeometry args={[0.0018, 0.0036, 0.0052]} />
              <Mat m="brass" />
            </mesh>
            {/* the temples lean in a little */}
            <group position={[0.0682, 0, -0.0128]} rotation={[0, 0.045, 0]}>
              <mesh geometry={g.temple} position={[0, 0, 0.0128]} castShadow>
                <Mat m="tortoise" />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
