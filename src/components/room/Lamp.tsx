"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { LIGHT, NIGHT } from "@/config/render";
import { useNightMix } from "@/lib/dayNight";
import { Mat } from "./materials";

type Props = {
  position: [number, number, number];
  variant?: "shade" | "globe";
  /** 0 = the lamp only glows and lights nothing around it (cheap) */
  intensity?: number;
  color?: string;
  scale?: number;
};

/** The light a lamp throws on its surroundings; stronger at night. */
export function LampLight({ position, intensity, color = LIGHT.lamp.color, distance }: { position: [number, number, number]; intensity: number; color?: string; distance: number }) {
  const ref = useRef<THREE.PointLight>(null);
  useNightMix((k) => void (ref.current!.intensity = intensity * THREE.MathUtils.lerp(1, NIGHT.lamp.boost, k)));
  return <pointLight ref={ref} position={position} color={color} distance={distance} decay={2} />;
}

/** Table lamp with a softly glowing neutral-white shade. */
export default function Lamp({ position, variant = "shade", intensity = 0, color = LIGHT.lamp.color, scale = 1 }: Props) {
  const base = useMemo(
    () => new THREE.LatheGeometry([[0, 0], [0.058, 0], [0.066, 0.012], [0.07, 0.045], [0.06, 0.09], [0.036, 0.13], [0.018, 0.15], [0.014, 0.17], [0, 0.17]].map(([x, y]) => new THREE.Vector2(x, y)), 40),
    []
  );
  return (
    <group position={position} scale={scale}>
      {variant === "shade" ? (
        <>
          <mesh geometry={base} castShadow receiveShadow>
            <Mat m="ceramic" />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.09, 10]} />
            <Mat m="brass" />
          </mesh>
          <mesh position={[0, 0.275, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 0.16, 40, 1, true]} />
            <Mat m="shade" />
          </mesh>
          {[0.196, 0.354].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[y < 0.25 ? 0.12 : 0.08, 0.0025, 6, 40]} />
              <Mat m="linen" />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh position={[0, 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.062, 0.07, 0.04, 32]} />
            <Mat m="ceramic" />
          </mesh>
          <mesh position={[0, 0.145, 0]}>
            <sphereGeometry args={[0.115, 36, 28]} />
            <Mat m="shade" />
          </mesh>
        </>
      )}
      {intensity > 0 && <LampLight position={[0, 0.27, 0.02]} color={color} intensity={intensity} distance={2.6} />}
    </group>
  );
}
