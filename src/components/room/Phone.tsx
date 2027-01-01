"use client";

import type * as THREE from "three";
import { LAYOUT } from "@/config/room";
import { PHONE } from "@/config/stops";
import { shape } from "@/lib/shapes";
import { Mat, type MatName } from "./materials";
import PhoneScreen from "./content/PhoneScreen";
import SoftShadow from "./SoftShadow";

const { w, d, lean } = PHONE;

const pose = { position: [PHONE.x, PHONE.y, PHONE.z] as [number, number, number], rotation: [-lean, PHONE.yaw, 0, "YXZ"] as [number, number, number, "YXZ"] };

const SHADOW = [
  { points: [[-0.012, 0.04], [0.012, 0.04], [0.012, -0.012], [-0.012, -0.012], [-0.012, 0.04]] as [number, number][], width: 0.044, blur: 0.009, alpha: 0.42 },
];

/** Contact phone on a bent metal stand. Its place and tilt come from PHONE in stops.ts, which the camera uses too. */
export default function Phone() {
  const g = shape("phone");
  const part = (geometry: THREE.BufferGeometry, m: MatName, props: { position?: [number, number, number]; rotation?: [number, number, number] } = {}) => (
    <mesh geometry={geometry} castShadow receiveShadow {...props}>
      <Mat m={m} />
    </mesh>
  );
  return (
    <>
      <group userData={{ fine: true }}>
        <group position={[PHONE.x, LAYOUT.desk.h, PHONE.z]} rotation={[0, PHONE.yaw, 0]}>
          <SoftShadow size={0.16} lines={SHADOW} position={[0, 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]} />
          {part(g.stand, "satin")}
          {part(g.ledge, "satin")}
        </group>
        <group {...pose}>
          {part(g.frame, "satin")}
          {part(g.face, "black", { position: [0, 0, d / 2 - 0.0003] })}
          {part(g.face, "frost", { position: [0, 0, -d / 2 + 0.0003], rotation: [0, Math.PI, 0] })}
          {/* power key on the right, volume on the left */}
          {part(g.long, "satin", { position: [w / 2, 0.022, 0] })}
          {part(g.short, "satin", { position: [-w / 2, 0.034, 0] })}
          {part(g.short, "satin", { position: [-w / 2, 0.021, 0] })}
          {/* two lenses on the back */}
          {[0.055, 0.036].map((y) => (
            <group key={y} position={[w / 2 - 0.0165, y, -d / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.0074, 0.0078, 0.0028, 32]} />
                <Mat m="satin" />
              </mesh>
              <mesh position={[0, -0.0008, 0]}>
                <cylinderGeometry args={[0.006, 0.006, 0.0018, 32]} />
                <Mat m="black" />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {/* outside "fine": clicks do not reach that layer */}
      <group {...pose}>
        <PhoneScreen />
      </group>
    </>
  );
}
