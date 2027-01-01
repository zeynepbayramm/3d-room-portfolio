"use client";

import type { ThreeElements } from "@react-three/fiber";
import { shape } from "@/lib/shapes";
import { Mat } from "./materials";
import SoftShadow from "./SoftShadow";

/** Seen from above: the lens rims touch down in the middle, the temples only at their tips. */
const SHADOW = [1, -1].flatMap((s) => [
  { points: [[s * 0.014, 0], [s * 0.034, -0.002], [s * 0.054, -0.004]] as [number, number][], width: 0.004, blur: 0.004, alpha: 0.6 },
  { points: [[s * 0.026, -0.001], [s * 0.041, -0.002]] as [number, number][], width: 0.0025, blur: 0.0015, alpha: 0.85 },
  { points: [[s * 0.066, -0.012], [s * 0.063, -0.09]] as [number, number][], width: 0.003, blur: 0.007, alpha: 0.4 },
  { points: [[s * 0.063, -0.09], [s * 0.061, -0.143]] as [number, number][], width: 0.003, blur: 0.003, alpha: 0.7 },
]);

/** Reading glasses in tortoiseshell acetate, open. Stand on y = 0 and face local +z; the temples reach back to z = -0.145. */
export default function Glasses(props: ThreeElements["group"]) {
  const g = shape("glasses");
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
