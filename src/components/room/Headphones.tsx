"use client";

import type * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";
import { shape } from "@/lib/shapes";
import { arch, BAND, TALL } from "@/lib/shapes/headphones";
import { Mat, type MatName } from "./materials";
import SoftShadow from "./SoftShadow";

/** On the board behind: a faint copy of the outline, centred on the middle of the headphones. */
const MIDDLE = -0.1;
const SHADOW = [
  { points: arch(0, 1.5).map((p): [number, number] => [p.x * 0.95, p.y - MIDDLE]), width: 0.012, blur: 0.012, alpha: 0.2 },
  ...[1, -1].map((s) => ({ points: [[s * 0.064, -0.125 - MIDDLE], [s * 0.062, -0.178 - MIDDLE]] as [number, number][], width: 0.05, blur: 0.016, alpha: 0.26 })),
];

/** Over-ear headphones hanging on a peg hook. The origin is the top of the band, 7 cm in front of the board. */
export default function Headphones({ turn = 0, ...props }: ThreeElements["group"] & { turn?: number }) {
  const g = shape("headphones");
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
