"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { LAYOUT, HD } from "@/config/room";
import { drapedCloth, makeBox, pillowGeometry } from "@/lib/geometry";
import { plaidTexture } from "@/lib/canvasTextures";
import { withSurface } from "@/lib/surface";
import { Mat, useMats } from "./materials";
import Teddy from "./Teddy";
import Lamp from "./Lamp";
import LightTouch from "./LightTouch";

export function Bed() {
  const { x: bx } = LAYOUT.bed;
  const mw = 1.5; // mattress width
  const headZ = -HD + 0.035; // headboard centre
  const mz0 = -HD + 0.07; // mattress head edge
  const mTop = 0.52;

  const { duvet: cotton } = useMats();
  // printed check on the same cotton weave as the duvet
  const check = useMemo(() => {
    const map = plaidTexture("red").clone();
    map.repeat.set(1 / 0.36, 1 / 0.36);
    map.needsUpdate = true;
    return withSurface(new THREE.MeshStandardMaterial({ map, normalMap: cotton.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 1, side: THREE.DoubleSide }), { rim: 0.15, rimPower: 2.5 });
  }, [cotton]);

  const duvet = useMemo(
    () => drapedCloth({ topW: mw, topL: 1.62, dropL: 0.3, dropR: 0.3, dropFoot: 0.28, dropHead: 0, edgeR: 0.07, wrinkle: 0.022, seed: 4, texSize: 0.62 }),
    []
  );
  const sherpa = useMemo(
    () => drapedCloth({ topW: mw, topL: 0.62, dropL: 0.26, dropR: 0.26, dropFoot: 0, dropHead: 0, edgeR: 0.06, wrinkle: 0.02, folds: 0.025, seed: 8, texSize: 0.45 }),
    []
  );
  const knit = useMemo(
    () => drapedCloth({ topW: mw, topL: 0.34, dropL: 0.2, dropR: 0.22, dropFoot: 0, dropHead: 0, edgeR: 0.07, wrinkle: 0.012, folds: 0.02, seed: 12, texSize: 0.4 }),
    []
  );
  const foldBack = useMemo(
    () => drapedCloth({ topW: mw, topL: 0.24, dropL: 0.29, dropR: 0.29, dropFoot: 0, dropHead: 0, edgeR: 0.08, wrinkle: 0.012, seed: 4, segZ: 30, texSize: 1 }),
    []
  );
  const pillowBig = useMemo(() => pillowGeometry(0.66, 0.42, 0.18, { seed: 2, seg: 30, lumpy: 0.16 }), []);
  const pillowMid = useMemo(() => pillowGeometry(0.5, 0.36, 0.15, { seed: 6, seg: 28, lumpy: 0.14 }), []);
  const pillowSmall = useMemo(() => pillowGeometry(0.44, 0.3, 0.13, { seed: 9, seg: 28, lumpy: 0.14 }), []);

  return (
    <group>
      {/* frame */}
      <mesh geometry={makeBox(1.58, 0.2, 2.1, { radius: 0.012, texSize: 0.8 })} position={[bx, 0.16, -HD + 1.07]} castShadow receiveShadow>
        <Mat m="oak" />
      </mesh>
      {[
        [-0.74, -HD + 0.1],
        [0.74, -HD + 0.1],
        [-0.74, -HD + 2.04],
        [0.74, -HD + 2.04],
      ].map(([dx, z], i) => (
        <mesh key={i} position={[bx + dx, 0.03, z]} castShadow>
          <boxGeometry args={[0.06, 0.06, 0.06]} />
          <Mat m="oak" />
        </mesh>
      ))}
      {/* headboard: oak back with padded bouclé channels */}
      <mesh geometry={makeBox(1.6, 1.02, 0.03, { radius: 0.012, texSize: 0.8, grain: "y" })} position={[bx, 0.53, -HD + 0.018]} castShadow receiveShadow>
        <Mat m="oak" />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} geometry={makeBox(0.218, 0.66, 0.085, { radius: 0.04, segments: 6, texSize: 0.8 })} position={[bx + (i - 3) * 0.2215, 0.705, headZ + 0.03]} castShadow receiveShadow>
          <Mat m="boucleBlush" />
        </mesh>
      ))}
      {/* mattress */}
      <mesh geometry={makeBox(mw, 0.26, 2.02, { radius: 0.06, segments: 4, texSize: 0.5 })} position={[bx, 0.39, mz0 + 1.01]} castShadow receiveShadow>
        <Mat m="linen" />
      </mesh>

      {/* cream duvet with its checked lining folded back */}
      <mesh geometry={duvet} position={[bx, mTop + 0.012, mz0 + 0.42]} castShadow receiveShadow>
        <Mat m="duvet" />
      </mesh>
      <mesh geometry={foldBack} material={check} position={[bx, mTop + 0.036, mz0 + 0.4]} castShadow receiveShadow />
      {/* sherpa throw + blush knit across the foot */}
      <mesh geometry={sherpa} position={[bx, mTop + 0.045, mz0 + 1.2]} rotation={[0, 0.03, 0]} castShadow receiveShadow>
        <Mat m="sherpa" />
      </mesh>
      <mesh geometry={knit} position={[bx + 0.04, mTop + 0.075, mz0 + 1.38]} rotation={[0, -0.07, 0]} castShadow receiveShadow>
        <Mat m="knit" />
      </mesh>

      {/* sleeping pillows against the headboard, cushions in front, the teddy leaning between them */}
      <mesh geometry={pillowBig} position={[bx - 0.4, mTop + 0.2, mz0 + 0.17]} rotation={[-0.3, 0.05, 0.03]} castShadow receiveShadow>
        <Mat m="snow" />
      </mesh>
      <mesh geometry={pillowBig} position={[bx + 0.33, mTop + 0.2, mz0 + 0.16]} rotation={[-0.28, -0.05, -0.03]} castShadow receiveShadow>
        <Mat m="rose" />
      </mesh>
      <mesh geometry={pillowMid} material={check} position={[bx - 0.42, mTop + 0.165, mz0 + 0.35]} rotation={[-0.5, 0.12, -0.05]} castShadow receiveShadow />
      <mesh geometry={pillowMid} position={[bx + 0.44, mTop + 0.175, mz0 + 0.33]} rotation={[-0.42, -0.16, 0.06]} castShadow receiveShadow>
        <Mat m="petal" />
      </mesh>
      <mesh geometry={pillowSmall} position={[bx + 0.56, mTop + 0.14, mz0 + 0.48]} rotation={[-0.55, -0.3, 0.04]} castShadow receiveShadow>
        <Mat m="lilac" />
      </mesh>
      <Teddy position={[bx + 0.04, mTop + 0.04, mz0 + 0.43]} rotation={[-0.12, 0.2, 0]} />
    </group>
  );
}

export function Nightstand() {
  const { x, z, w, d, h } = LAYOUT.nightstand;
  const lampY = h;
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={makeBox(w, 0.04, d, { radius: 0.006, texSize: 0.7 })} position={[0, h - 0.02, 0]} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      <mesh geometry={makeBox(w - 0.03, h - 0.14, d - 0.02, { radius: 0.004, texSize: 0.7 })} position={[0, (h - 0.14) / 2 + 0.1, -0.005]} castShadow receiveShadow>
        <Mat m="white" />
      </mesh>
      {[0.38, 0.19].map((y, i) => (
        <group key={i}>
          <mesh geometry={makeBox(w - 0.05, 0.16, 0.02, { radius: 0.004, texSize: 0.5, grain: "x" })} position={[0, y + 0.07, d / 2 - 0.0]} castShadow>
            <Mat m="light" />
          </mesh>
          <mesh position={[0, y + 0.07, d / 2 + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.02, 14]} />
            <Mat m="brass" />
          </mesh>
        </group>
      ))}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (w / 2 - 0.03), 0.05, sz * (d / 2 - 0.03)]}>
          <cylinderGeometry args={[0.018, 0.012, 0.1, 10]} />
          <Mat m="oak" />
        </mesh>
      ))}
      <Lamp variant="shade" position={[0.03, lampY, -0.02]} intensity={0.9} />
      <LightTouch kind="lamp" size={[0.27, 0.37, 0.27]} position={[0.03, lampY + 0.18, -0.02]} />
      {/* water glass */}
      <mesh position={[0.15, lampY + 0.045, 0.12]}>
        <cylinderGeometry args={[0.028, 0.024, 0.09, 28, 1, true]} />
        <Mat m="glass" />
      </mesh>
      <mesh position={[0.15, lampY + 0.026, 0.12]}>
        <cylinderGeometry args={[0.0255, 0.0235, 0.045, 28]} />
        <Mat m="glass" />
      </mesh>
      {/* small book stack */}
      {[
        [0.12, "#e9bfbc", -0.13],
        [0.1, "#efe6da", -0.13],
      ].map(([bh, c, dx], i) => (
        <mesh key={i} position={[(dx as number) - 0.02, lampY + 0.015 + i * 0.03, 0.04]} rotation={[0, i * 0.2, 0]} castShadow>
          <boxGeometry args={[0.16, 0.028, 0.115]} />
          <meshStandardMaterial color={c as string} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}
