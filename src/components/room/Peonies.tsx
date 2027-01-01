"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useNightMix } from "@/lib/dayNight";
import { vaseProfile } from "@/lib/peonies";
import { shape } from "@/lib/shapes";
import { withSurface } from "@/lib/surface";
import { Mat } from "./materials";

/** too high up to show in the blurred floor reflection */
const FINE = { fine: true };

/** Pink peonies in a glass vase. */
export default function Peonies({ position }: { position: [number, number, number] }) {
  const geo = shape("peonies");
  const { vase, mat } = useMemo(
    () => ({
      vase: new THREE.LatheGeometry(new THREE.SplineCurve(vaseProfile.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48), 40),
      mat: {
        green: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
        // thin petals let light through, hence the faint glow
        petals: withSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, emissive: "#ffd9d4", emissiveIntensity: 0.16, side: THREE.DoubleSide }), { scale: [50, 50, 50], tone: 0.08, rim: 0.3, rimPower: 2 }),
      },
    }),
    []
  );
  useNightMix((k) => void (mat.petals.emissiveIntensity = 0.16 * (1 - 0.35 * k)));
  return (
    <group position={position} userData={FINE}>
      <mesh geometry={geo.petals} material={mat.petals} castShadow receiveShadow />
      <mesh geometry={geo.green} material={mat.green} castShadow receiveShadow />
      <mesh geometry={vase}>
        <Mat m="glass" />
      </mesh>
    </group>
  );
}
