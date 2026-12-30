"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { LAYOUT } from "@/config/room";
import { PHONE } from "@/config/stops";
import { roundedOutline, roundedPlane } from "@/lib/geometry";
import { sweep } from "@/lib/sweep";
import { Mat, type MatName } from "./materials";
import PhoneScreen from "./content/PhoneScreen";
import SoftShadow from "./SoftShadow";

const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0);
const Z = V(0, 0, 1);

const { w, h, d, lean } = PHONE;
const CORNER = 0.0112;
/** half thickness of the metal frame */
const RIM = 0.0014;

/** Point beside the phone in the stand's upright frame: `up` along its back, `out` towards the viewer. */
const beside = (up: number, out: number) => V(0, PHONE.y - LAYOUT.desk.h + up * Math.cos(lean) + out * Math.sin(lean), out * Math.cos(lean) - up * Math.sin(lean));

function parts() {
  const back = -d / 2 - 0.0016;
  const foot = -h / 2 - 0.0016;
  return {
    frame: sweep(roundedOutline(w - RIM * 2, h - RIM * 2, CORNER - RIM, 7).map((p) => V(p.x, p.y)), { normal: Z, closed: true, steps: 120, sides: 16, square: 4.5, section: () => [d / 2, RIM] }),
    face: roundedPlane(w - RIM * 2, h - RIM * 2, CORNER - RIM),
    key: (length: number) => sweep([V(0, -length / 2), V(0, 0), V(0, length / 2)], { normal: Z, steps: 6, sides: 12, square: 4, section: () => [0.0014, 0.0007] }),
    // one bent sheet of metal: rest, round the front, foot
    stand: sweep([beside(0.026, back), beside(0, back), beside(-0.034, back), beside(-0.062, back), V(0, 0.0165, 0.0205), V(0, 0.0075, 0.0212), V(0, 0.0024, 0.0145), V(0, 0.0015, 0.004), V(0, 0.0015, -0.022), V(0, 0.0015, -0.05)], {
      normal: X,
      steps: 64,
      sides: 20,
      square: 7,
      section: (t) => [0.021 + 0.011 * t * t, 0.0014],
    }),
    ledge: sweep([beside(foot, back), beside(foot, 0), beside(foot, d / 2 + 0.0008), beside(foot + 0.0012, d / 2 + 0.0024), beside(foot + 0.0042, d / 2 + 0.0026)], { normal: X, steps: 24, sides: 16, square: 6, section: () => [0.0145, 0.0012] }),
  };
}

const pose = { position: [PHONE.x, PHONE.y, PHONE.z] as [number, number, number], rotation: [-lean, PHONE.yaw, 0, "YXZ"] as [number, number, number, "YXZ"] };

const SHADOW = [
  { points: [[-0.012, 0.04], [0.012, 0.04], [0.012, -0.012], [-0.012, -0.012], [-0.012, 0.04]] as [number, number][], width: 0.044, blur: 0.009, alpha: 0.42 },
];

/** Contact phone on a bent metal stand. Its place and tilt come from PHONE in stops.ts, which the camera uses too. */
export default function Phone() {
  const g = useMemo(() => {
    const { key, ...rest } = parts();
    return { ...rest, long: key(0.0155), short: key(0.0098) };
  }, []);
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
