"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { sweep } from "@/lib/sweep";
import { Mat, type MatName } from "./materials";
import SoftShadow from "./SoftShadow";

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0);
const Z = V(0, 0, 1);

/** Band: the upper half of an ellipse with its top at y = 0. */
const BAND = { a: 0.075, b: 0.083 };
const arch = (inset: number, reach: number) =>
  Array.from({ length: 21 }, (_, i) => {
    const t = (i / 10 - 1) * reach;
    return V(Math.sin(t) * (BAND.a - inset), Math.cos(t) * (BAND.b - inset) - BAND.b);
  });

/** Ear cups are a little taller than wide. */
const TALL = 1.17;
const YOKE = 0.0405;

function parts() {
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

/** On the board behind: a faint copy of the outline, centred on the middle of the headphones. */
const MIDDLE = -0.1;
const SHADOW = [
  { points: arch(0, 1.5).map((p): [number, number] => [p.x * 0.95, p.y - MIDDLE]), width: 0.012, blur: 0.012, alpha: 0.2 },
  ...[1, -1].map((s) => ({ points: [[s * 0.064, -0.125 - MIDDLE], [s * 0.062, -0.178 - MIDDLE]] as [number, number][], width: 0.05, blur: 0.016, alpha: 0.26 })),
];

/** Over-ear headphones hanging on a peg hook. The origin is the top of the band, 7 cm in front of the board. */
export default function Headphones({ turn = 0, ...props }: ThreeElements["group"] & { turn?: number }) {
  const g = useMemo(parts, []);
  const part = (geometry: THREE.BufferGeometry, m: MatName) => (
    <mesh geometry={geometry} castShadow receiveShadow>
      <Mat m={m} />
    </mesh>
  );
  return (
    <group userData={{ fine: true }} {...props}>
      <SoftShadow size={0.34} lines={SHADOW} position={[0.006, MIDDLE - 0.012, -0.0695]} />
      <group position={[0, -0.0147, 0]}>
        {part(g.hook, "brass")}
        <mesh position={[0, 0, -0.0595]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.0085, 0.009, 0.003, 28]} />
          <Mat m="brass" />
        </mesh>
      </group>
      <group rotation={[0, turn, 0]}>
        {part(g.band, "shell")}
        {part(g.pad, "cushion")}
        {[1, -1].map((s) => (
          <group key={s} scale={[s, 1, 1]} position={[s * BAND.a, -BAND.b, 0]} rotation={[0, 0, s * -0.07]}>
            {part(g.sleeve, "shell")}
            {part(g.arm, "steel")}
            <group position={[-0.0026, -0.0688, 0]} rotation={[0, 0.06, 0]}>
              {part(g.yoke, "steel")}
              {[1, -1].map((e) => (
                <mesh key={e} position={[0, 0, e * 0.0385]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.0026, 0.0026, 0.007, 16]} />
                  <Mat m="steel" />
                </mesh>
              ))}
              {/* the cups tip a little on their pivots, as they do when nobody wears them */}
              <group rotation={[0, 0, 0.09]}>
                <group scale={[1, TALL, 1]} rotation={[0, 0, 0]}>
                  <group rotation={[0, 0, -Math.PI / 2]}>
                    {part(g.shell, "shell")}
                    {part(g.lip, "ink")}
                    {part(g.cushion, "cushion")}
                    <mesh position={[0, 0.0138, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[0.0212, 0.0007, 8, 56]} />
                      <Mat m="brass" />
                    </mesh>
                    {/* speaker cloth inside the cushion */}
                    <mesh position={[0, -0.0125, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <circleGeometry args={[0.022, 32]} />
                      <Mat m="ink" />
                    </mesh>
                  </group>
                </group>
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
