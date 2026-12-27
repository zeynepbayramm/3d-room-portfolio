"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { LAYOUT, HW } from "@/config/room";
import { makeBox } from "@/lib/geometry";
import { pegboardTexture, type ArtKind } from "@/lib/canvasTextures";
import { mulberry32, range } from "@/lib/random";
import { LampLight } from "./Lamp";
import { Mat, useMats } from "./materials";
import { Frame } from "./Decor";
import GLBProp from "./GLBProp";
import Laptop from "./Laptop";
import AboutBoard from "./content/AboutBoard";
import PhoneScreen from "./content/PhoneScreen";


export function Desk() {
  const { x, z, w, l, h } = LAYOUT.desk;
  return (
    <group>
      {/* top (grain runs along the desk length) */}
      <mesh geometry={makeBox(w, 0.04, l, { radius: 0.006, texSize: 0.9, grain: "z" })} position={[x, h - 0.02, z]} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      {/* panel legs + modesty panel */}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={makeBox(w - 0.06, h - 0.04, 0.04, { radius: 0.004, texSize: 0.8 })} position={[x - 0.01, (h - 0.04) / 2, z + s * (l / 2 - 0.05)]} castShadow receiveShadow>
          <Mat m="white" />
        </mesh>
      ))}
      <mesh geometry={makeBox(0.025, 0.4, l - 0.14, { radius: 0.003, texSize: 0.8 })} position={[x + w / 2 - 0.06, h - 0.27, z]} castShadow receiveShadow>
        <Mat m="white" />
      </mesh>
      {/* desk mat */}
      <mesh position={[x - 0.1, h + 0.002, z + 0.05]} receiveShadow>
        <boxGeometry args={[0.32, 0.004, 0.78]} />
        <Mat m="linen" />
      </mesh>

      <Laptop />
      {/* mouse */}
      <mesh position={[x - 0.1, h + 0.017, z + 0.37]} scale={[1, 0.55, 1.5]} castShadow>
        <sphereGeometry args={[0.032, 20, 14]} />
        <Mat m="plastic" />
      </mesh>

      {/* desk accessories: notebook, mug, plant, phone stand */}
      <mesh position={[x - 0.1, h + 0.014, z - 0.42]} rotation={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.15, 0.022, 0.21]} />
        <Mat m="blush" />
      </mesh>
      <group position={[x - 0.12, h, z - 0.7]}>
        <mesh position={[0, 0.045, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.035, 0.09, 24]} />
          <Mat m="ceramic" />
        </mesh>
        <mesh position={[0, 0.088, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.034, 24]} />
          <meshStandardMaterial color="#3a2415" roughness={0.3} />
        </mesh>
      </group>
      {/* mug handle, coaster, pencils, sticky notes, glasses, earbuds case */}
      <mesh position={[x - 0.12, h + 0.047, z - 0.742]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[0.022, 0.005, 10, 24]} />
        <Mat m="ceramic" />
      </mesh>
      <mesh position={[x - 0.12, h + 0.003, z - 0.7]} receiveShadow>
        <cylinderGeometry args={[0.052, 0.052, 0.006, 32]} />
        <Mat m="oak" />
      </mesh>
      {["#e9c9c0", "#b9c7b4", "#bdd0de", "#e6cf9f", "#c9cbcd"].map((c, i) => (
        <mesh key={c} position={[x + 0.24 + Math.cos(i * 1.26) * 0.014, h + 0.1, z - 0.62 + Math.sin(i * 1.26) * 0.014]} rotation={[Math.sin(i * 1.26) * 0.13, 0, -Math.cos(i * 1.26) * 0.13]} castShadow>
          <cylinderGeometry args={[0.0036, 0.0036, 0.165, 8]} />
          <meshStandardMaterial color={c} roughness={0.5} />
        </mesh>
      ))}
      {[["#f6e9b8", 0], ["#d9e6ee", 0.006]].map(([c, dy], i) => (
        <mesh key={i} position={[x - 0.2, h + 0.004 + (dy as number), z + 0.6 + i * 0.008]} rotation={[0, 0.2 + i * 0.12, 0]} castShadow>
          <boxGeometry args={[0.075, 0.006, 0.075]} />
          <meshStandardMaterial color={c as string} roughness={0.95} />
        </mesh>
      ))}
      <group position={[x - 0.1, h + 0.034, z - 0.4]} rotation={[-Math.PI / 2, 0, 1.7]}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.031, 0, 0]} castShadow>
              <torusGeometry args={[0.024, 0.0017, 8, 32]} />
              <Mat m="brass" />
            </mesh>
            <mesh position={[s * 0.031, 0, 0]}>
              <circleGeometry args={[0.024, 28]} />
              <Mat m="glass" />
            </mesh>
            <mesh position={[s * 0.045, 0.055, -0.002]}>
              <cylinderGeometry args={[0.0014, 0.0014, 0.11, 6]} />
              <Mat m="brass" />
            </mesh>
          </group>
        ))}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0014, 0.0014, 0.016, 6]} />
          <Mat m="brass" />
        </mesh>
      </group>
      {/* pen cup */}
      <mesh position={[x + 0.24, h + 0.05, z - 0.62]} castShadow>
        <cylinderGeometry args={[0.035, 0.033, 0.1, 20]} />
        <Mat m="ceramic" />
      </mesh>
      <GLBProp name="potted_plant_04" height={0.18} position={[x + 0.18, h, z - 0.76]} />
      {/* phone on stand */}
      <group position={[x + 0.08, h + 0.07, z + 0.72]} rotation={[0, -0.9, -0.12]}>
        <mesh castShadow>
          <boxGeometry args={[0.012, 0.14, 0.07]} />
          <Mat m="ink" />
        </mesh>
        <PhoneScreen />
      </group>
      <DeskLamp position={[x + 0.2, h, z + 0.78]} />
    </group>
  );
}

function DeskLamp({ position }: { position: [number, number, number] }) {
  const { shade: mat } = useMats();
  return (
    <group position={position}>
      <mesh position={[0, 0.01, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 0.02, 28]} />
        <Mat m="ceramic" />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 0.4, 10]} />
        <Mat m="ceramic" />
      </mesh>
      {/* light bar head */}
      <mesh position={[-0.03, 0.41, 0]} rotation={[0, 0, Math.PI / 2 - 0.0]} material={mat}>
        <capsuleGeometry args={[0.012, 0.16, 6, 12]} />
      </mesh>
      <LampLight position={[-0.05, 0.36, 0]} intensity={0.35} distance={2.4} />
    </group>
  );
}

/** Pegboard "inspiration board" on the right wall with photos & headphones. */
export function Pegboard() {
  const base = useMemo(() => pegboardTexture(), []);
  const tex = useMemo(() => {
    const t = base.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.45 / 0.4, 0.9 / 0.4);
    t.needsUpdate = true;
    return t;
  }, [base]);
  const photos = useMemo(() => {
    const rnd = mulberry32(77);
    const kinds: ArtKind[] = ["mountain", "lake", "city", "sea", "forest", "botanical", "dawn", "abstract"];
    const out: { x: number; y: number; w: number; h: number; kind: ArtKind; seed: number; rot: number }[] = [];
    const cols = 6;
    const rows = 3;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (r === 0 && c === 5) continue; // headphones spot
        if (r < 2 && c >= 1 && c <= 4) continue; // bio note, portrait and tool cards (AboutBoard)
        const portrait = rnd() > 0.45;
        out.push({
          x: -0.62 + c * 0.244 + range(rnd, -0.015, 0.015),
          y: 0.28 - r * 0.27 + range(rnd, -0.02, 0.02),
          w: portrait ? 0.1 : 0.13,
          h: portrait ? 0.13 : 0.1,
          kind: kinds[Math.floor(rnd() * kinds.length)],
          seed: 20 + r * cols + c,
          rot: range(rnd, -0.06, 0.06),
        });
      }
    return out;
  }, []);
  return (
    <group position={[HW - 0.012, 1.45, LAYOUT.desk.z]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[1.45, 0.9, 0.018]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      {photos.map((p, i) => (
        <Frame key={i} w={p.w} h={p.h} kind={p.kind} seed={p.seed} matted={false} color="#f4ede0" position={[p.x, p.y, 0.009]} rotation={[0, 0, p.rot]} />
      ))}
      <AboutBoard />
      {/* headphones on a hook */}
      <group position={[0.62, 0.22, 0.04]}>
        <mesh position={[0, 0.02, 0.01]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.085, 0.011, 10, 28, Math.PI]} />
          <Mat m="plastic" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.085, -0.01, 0.01]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.042, 0.035, 24]} />
            <Mat m="linen" />
          </mesh>
        ))}
        <mesh position={[0, 0.1, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 0.04, 8]} />
          <Mat m="brass" />
        </mesh>
      </group>
    </group>
  );
}

/** Ergonomic office chair — cream mesh/fabric, light-grey base, armrests, casters. Faces local +z. */
export function Chair() {
  const { x, z, rot } = LAYOUT.chair;
  
  
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {/* star base */}
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0.15, 0.1, 0]} rotation={[0, 0, -0.06]} castShadow>
              <boxGeometry args={[0.3, 0.035, 0.05]} />
              <Mat m="plastic" />
            </mesh>
            <mesh position={[0.3, 0.035, 0]} castShadow>
              <sphereGeometry args={[0.032, 14, 12]} />
              <Mat m="grey" />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 0.05, 20]} />
        <Mat m="plastic" />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 0.3, 14]} />
        <Mat m="steel" />
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[0.28, 0.04, 0.26]} />
        <Mat m="plastic" />
      </mesh>
      {/* seat */}
      <mesh geometry={makeBox(0.5, 0.085, 0.5, { radius: 0.035, segments: 4 })} position={[0, 0.5, 0.03]} castShadow receiveShadow>
        <Mat m="snow" />
      </mesh>
      {/* back support + backrest */}
      <mesh position={[0, 0.62, -0.25]} rotation={[-0.15, 0, 0]} castShadow>
        <boxGeometry args={[0.05, 0.28, 0.04]} />
        <Mat m="plastic" />
      </mesh>
      <mesh geometry={makeBox(0.46, 0.56, 0.07, { radius: 0.03, segments: 4 })} position={[0, 0.93, -0.28]} rotation={[-0.14, 0, 0]} castShadow receiveShadow>
        <Mat m="snow" />
      </mesh>
      <mesh position={[0, 0.93, -0.245]} rotation={[-0.14, 0, 0]}>
        <boxGeometry args={[0.4, 0.5, 0.012]} />
        <Mat m="sherpa" />
      </mesh>
      {/* armrests */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.27, 0.54, 0.0]}>
          <mesh position={[0, 0.07, -0.08]} castShadow>
            <boxGeometry args={[0.025, 0.16, 0.025]} />
            <Mat m="plastic" />
          </mesh>
          <mesh position={[0, 0.16, 0.02]} castShadow>
            <boxGeometry args={[0.055, 0.025, 0.27]} />
            <Mat m="linen" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
