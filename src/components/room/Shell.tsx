"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { DOOR, HD, HW, H, LAYOUT, ROOM, WINDOW } from "@/config/room";
import { curtainGeometry, makeBox } from "@/lib/geometry";
import { paperLanternTexture, windowDayTexture, windowNightTexture } from "@/lib/canvasTextures";
import { C } from "@/config/palette";
import { NIGHT, type Quality } from "@/config/render";
import { useNight, useNightMix } from "@/lib/dayNight";
import Floor from "./Floor";
import LightTouch from "./LightTouch";
import { Mat } from "./materials";

const TRIM = C.trim;
const LIVE = { live: true };
const ROCKER = makeBox(0.052, 0.056, 0.008, { radius: 0.003 });
const SKY_GLOW = new THREE.Color().setScalar(1.9);

type Hole = { x0: number; x1: number; y0: number; y1: number };

function wallGeometry(w: number, h: number, holes: Hole[] = []) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.lineTo(-w / 2, 0);
  for (const o of holes) {
    const p = new THREE.Path();
    p.moveTo(o.x0, o.y0);
    p.lineTo(o.x0, o.y1);
    p.lineTo(o.x1, o.y1);
    p.lineTo(o.x1, o.y0);
    p.lineTo(o.x0, o.y0);
    s.holes.push(p);
  }
  return new THREE.ShapeGeometry(s);
}

function Wall({ w, h = H, holes, position, rotationY, cast = true, m = "wall" }: { w: number; h?: number; holes?: Hole[]; position: [number, number, number]; rotationY: number; cast?: boolean; m?: "wall" | "wallBlush" }) {
  const geo = useMemo(() => wallGeometry(w, h, holes), [w, h, holes]);
  return (
    <mesh geometry={geo} position={position} rotation={[0, rotationY, 0]} castShadow={cast} receiveShadow>
      <Mat m={m} />
    </mesh>
  );
}

const Trim = ({ args, position, color = TRIM }: { args: [number, number, number]; position: [number, number, number]; color?: string }) => (
  <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={args} />
    <meshStandardMaterial color={color} roughness={0.55} />
  </mesh>
);

/** What is outside; the night view fades in over the day. */
function Outdoors({ position, w, h }: { position: [number, number, number]; w: number; h: number }) {
  const [day, night] = useMemo(() => [windowDayTexture(), windowNightTexture()], []);
  const dark = useRef<THREE.MeshBasicMaterial>(null);
  useNightMix((k) => void (dark.current!.opacity = k));
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={day} color={SKY_GLOW} />
      </mesh>
      <mesh position={[0, 0, 0.01]} renderOrder={-1}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={dark} map={night} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Sheer cloth: far side of the folds first, then the near side. No depth writing, or folds would cut patches out of each other. */
function Curtain({ geometry, z }: { geometry: THREE.BufferGeometry; z: number }) {
  const sides = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  // daylight shines through the cloth
  useNightMix((k) => sides.current.forEach((m) => m && (m.emissiveIntensity = 0.12 * (1 - k))));
  return [THREE.BackSide, THREE.FrontSide].map((side, i) => (
    <mesh key={side} geometry={geometry} position={[0.13, 2.46, z]} rotation={[0, Math.PI / 2, 0]} renderOrder={side === THREE.FrontSide ? 1 : 0}>
      <meshStandardMaterial ref={(m) => void (sides.current[i] = m)} color="#fdf1ee" emissive="#fff3f0" transparent depthWrite={false} opacity={0.72} roughness={1} side={side} />
    </mesh>
  ));
}

/** Floor, four walls (window + door openings), hidden ceiling, trim, window, door, curtains, rug. */
export default function Shell({ quality }: { quality: Quality }) {
  const curtain = useMemo(() => curtainGeometry(0.4, 2.46, { pleat: 0.075, depth: 0.026 }), []);
  const curtain2 = useMemo(() => curtainGeometry(0.4, 2.46, { pleat: 0.075, depth: 0.026, seed: 9 }), []);

  const winCx = (WINDOW.zMin + WINDOW.zMax) / 2;
  const winW = WINDOW.zMax - WINDOW.zMin;
  const winH = WINDOW.top - WINDOW.sill;
  const winCy = (WINDOW.top + WINDOW.sill) / 2;
  const doorCx = (DOOR.xMin + DOOR.xMax) / 2;
  const doorW = DOOR.xMax - DOOR.xMin;

  return (
    <group>
      <Floor quality={quality} />
      {/* ---------- ceiling: plain, only seen when looking up ---------- */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, 0]}>
        <planeGeometry args={[ROOM.width, ROOM.depth]} />
        <meshStandardMaterial color={C.ceiling} roughness={1} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H + 0.1, 0]} castShadow>
        <planeGeometry args={[ROOM.width + 0.4, ROOM.depth + 0.4]} />
        <Mat m="wall" />
      </mesh>

      {/* ---------- walls ---------- */}
      <Wall w={ROOM.width} position={[0, 0, -HD]} rotationY={0} m="wallBlush" />
      <Wall
        w={ROOM.width}
        position={[0, 0, HD]}
        rotationY={Math.PI}
        holes={[{ x0: -DOOR.xMax, x1: -DOOR.xMin, y0: 0, y1: DOOR.height }]}
       
      />
      <Wall
        w={ROOM.depth}
        cast={false}
        position={[-HW, 0, 0]}
        rotationY={Math.PI / 2}
        holes={[{ x0: -WINDOW.zMax, x1: -WINDOW.zMin, y0: WINDOW.sill, y1: WINDOW.top }]}
       
      />
      {/* outer skin: casts the window-shaped sun patch from a little further out, so frames on the wall get no light leaks */}
      <Wall
        w={ROOM.depth + 0.4}
        h={H + 0.15}
        position={[-HW - 0.1, 0, 0]}
        rotationY={Math.PI / 2}
        holes={[{ x0: -WINDOW.zMax, x1: -WINDOW.zMin, y0: WINDOW.sill, y1: WINDOW.top }]}
       
      />
      <Wall w={ROOM.depth} position={[HW, 0, 0]} rotationY={-Math.PI / 2} />

      {/* ---------- baseboards & crown ---------- */}
      <Trim args={[ROOM.width, 0.1, 0.02]} position={[0, 0.05, -HD + 0.01]} />
      <Trim args={[DOOR.xMin + HW, 0.1, 0.02]} position={[(-HW + DOOR.xMin) / 2, 0.05, HD - 0.01]} />
      <Trim args={[HW - DOOR.xMax, 0.1, 0.02]} position={[(DOOR.xMax + HW) / 2, 0.05, HD - 0.01]} />
      <Trim args={[0.02, 0.1, ROOM.depth]} position={[-HW + 0.01, 0.05, 0]} />
      <Trim args={[0.02, 0.1, ROOM.depth]} position={[HW - 0.01, 0.05, 0]} />
      <Trim args={[ROOM.width, 0.06, 0.06]} position={[0, H - 0.03, -HD + 0.03]} />
      <Trim args={[ROOM.width, 0.06, 0.06]} position={[0, H - 0.03, HD - 0.03]} />
      <Trim args={[0.06, 0.06, ROOM.depth]} position={[-HW + 0.03, H - 0.03, 0]} />
      <Trim args={[0.06, 0.06, ROOM.depth]} position={[HW - 0.03, H - 0.03, 0]} />

      {/* ---------- window (left wall) ---------- */}
      <group position={[-HW, 0, 0]}>
        <Outdoors position={[-0.6, winCy, winCx]} w={winW + 1.6} h={winH + 1.2} />
        {/* frame + reveal */}
        {[
          [winW + 0.08, 0.06, WINDOW.top + 0.01, winCx],
          [winW + 0.08, 0.06, WINDOW.sill - 0.01, winCx],
        ].map(([w, t, y, z], i) => (
          <mesh key={i} position={[-0.06, y, z]} castShadow>
            <boxGeometry args={[0.2, t, w]} />
            <Mat m="trim" />
          </mesh>
        ))}
        {[WINDOW.zMin - 0.01, WINDOW.zMax + 0.01].map((z, i) => (
          <mesh key={i} position={[-0.06, winCy, z]} castShadow>
            <boxGeometry args={[0.2, winH, 0.06]} />
            <Mat m="trim" />
          </mesh>
        ))}
        <mesh position={[-0.04, winCy, winCx]}>
          <boxGeometry args={[0.04, winH, 0.04]} />
          <Mat m="trim" />
        </mesh>
        <mesh position={[-0.04, winCy, winCx]}>
          <boxGeometry args={[0.04, 0.04, winW]} />
          <Mat m="trim" />
        </mesh>
        {/* sill: ends behind the curtains */}
        <mesh position={[0, WINDOW.sill - 0.03, winCx]} castShadow receiveShadow>
          <boxGeometry args={[0.15, 0.04, winW + 0.14]} />
          <Mat m="white" />
        </mesh>
        {/* curtain rod + panels */}
        <mesh position={[0.1, 2.5, winCx]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, winW + 0.75, 12]} />
          <Mat m="brass" />
        </mesh>
        <Curtain geometry={curtain} z={WINDOW.zMin - 0.025} />
        <Curtain geometry={curtain2} z={WINDOW.zMax + 0.09} />
      </group>

      {/* ---------- door (front wall) ---------- */}
      <group position={[doorCx, 0, HD]}>
        <mesh position={[0, DOOR.height / 2, -0.025]} castShadow receiveShadow>
          <boxGeometry args={[doorW + 0.01, DOOR.height, 0.045]} />
          <Mat m="white" />
        </mesh>
        {/* closes the gap round the door: no dark slit, and no sun slipping in from outside */}
        <mesh position={[0, DOOR.height / 2 + 0.02, 0.012]} castShadow receiveShadow>
          <boxGeometry args={[doorW + 0.08, DOOR.height + 0.08, 0.02]} />
          <Mat m="trim" />
        </mesh>
        <DoorPanel y={0.6} w={doorW - 0.3} h={0.78} />
        <DoorPanel y={1.5} w={doorW - 0.3} h={0.7} />
        <group position={[-doorW / 2 + 0.08, 1.0, -0.051]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.008, 24]} />
            <Mat m="brass" />
          </mesh>
          <mesh position={[0, 0, -0.022]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.04, 12]} />
            <Mat m="brass" />
          </mesh>
          <mesh position={[0.05, 0, -0.042]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.008, 0.1, 6, 12]} />
            <Mat m="brass" />
          </mesh>
        </group>
        {/* casing */}
        <mesh position={[0, DOOR.height + 0.03, -0.03]}>
          <boxGeometry args={[doorW + 0.14, 0.07, 0.07]} />
          <Mat m="trim" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (doorW / 2 + 0.035), DOOR.height / 2, -0.03]}>
            <boxGeometry args={[0.07, DOOR.height, 0.07]} />
            <Mat m="trim" />
          </mesh>
        ))}
      </group>

      {/* ---------- rug ---------- */}
      <mesh
        geometry={makeBox(LAYOUT.rug.w, 0.022, LAYOUT.rug.l, { radius: 0.01, texSize: 0.7 })}
        position={[LAYOUT.rug.x, 0.011, LAYOUT.rug.z]}
        receiveShadow
      >
        <Mat m="boucle" />
      </mesh>
      <RugFringe />
      {[0.1, 0.14].map((m) => (
        <RugStripe key={m} inset={m} />
      ))}

      <Pendant position={[0.42, 2.24, 0.25]} />
      {/* light switches by the door and beside the bed (day / night), socket by the bed */}
      <WallPlate position={[DOOR.xMin - 0.14, 1.12, HD - 0.005]} rotationY={Math.PI} kind="switch" />
      <WallPlate position={[0.0, 1.2, -HD + 0.005]} rotationY={0} kind="switch" />
      <WallPlate position={[0.42, 0.3, -HD + 0.005]} rotationY={0} kind="socket" />
    </group>
  );
}

function RugStripe({ inset }: { inset: number }) {
  const { x, z, w, l } = LAYOUT.rug;
  const mat = <meshStandardMaterial color={C.rose} roughness={1} />;
  return (
    <group position={[x, 0.0225, z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0, s * (l / 2 - inset)]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[w - inset * 2, 0.012]} />
          {mat}
        </mesh>
      ))}
    </group>
  );
}

/** Cotton tassels on both short ends of the rug. */
function RugFringe() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { x, z, w, l } = LAYOUT.rug;
  const N = 84;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < N * 2; i++) {
      const s = i < N ? -1 : 1;
      const t = ((i % N) + 0.5) / N;
      d.position.set(x + (t - 0.5) * w, 0.005, z + s * (l / 2 + 0.028));
      d.rotation.set(0, Math.sin(i * 12.9) * 0.22, 0);
      d.scale.set(1, 1, 0.85 + Math.abs(Math.sin(i * 7.3)) * 0.3);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [x, z, w, l]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N * 2]} receiveShadow frustumCulled={false}>
      <boxGeometry args={[0.009, 0.007, 0.06]} />
      <meshStandardMaterial color="#f6f3ec" roughness={1} />
    </instancedMesh>
  );
}

/** Rounded moulding laid on the door as a frame; wide enough to stay smooth from across the room. */
function DoorPanel({ y, w, h }: { y: number; w: number; h: number }) {
  const t = 0.024;
  const across = useMemo(() => makeBox(w, t, 0.018, { radius: 0.007, segments: 4 }), [w]);
  const up = useMemo(() => makeBox(t, h - t * 2, 0.018, { radius: 0.007, segments: 4 }), [h]);
  return (
    <group position={[0, y, -0.0475]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={across} position={[0, (s * (h - t)) / 2, 0]} receiveShadow>
            <Mat m="white" />
          </mesh>
          <mesh geometry={up} position={[(s * (w - t)) / 2, 0, 0]} receiveShadow>
            <Mat m="white" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Ribbed paper lantern hanging from the ceiling. */
function Pendant({ position }: { position: [number, number, number] }) {
  const tex = useMemo(() => paperLanternTexture(), []);
  const paper = useRef<THREE.MeshStandardMaterial>(null);
  useNightMix((k) => void (paper.current!.emissiveIntensity = THREE.MathUtils.lerp(0.35, NIGHT.lantern, k)));
  return (
    <group position={position}>
      <mesh scale={[1, 0.86, 1]}>
        <sphereGeometry args={[0.21, 40, 28]} />
        <meshStandardMaterial ref={paper} map={tex} bumpMap={tex} bumpScale={1.5} color="#ffffff" emissive="#fff1dc" emissiveMap={tex} roughness={0.95} />
      </mesh>
      <mesh position={[0, (H - position[1]) / 2 + 0.08, 0]}>
        <cylinderGeometry args={[0.003, 0.003, H - position[1] - 0.16, 6]} />
        <meshStandardMaterial color="#e9e6df" roughness={0.8} />
      </mesh>
      <mesh position={[0, H - position[1] - 0.012, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.024, 28]} />
        <meshStandardMaterial color={C.lacquer} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** The part of a light switch that tips; a click turns day into night and back. */
function Rocker() {
  const night = useNight();
  return (
    <group userData={LIVE}>
      <mesh geometry={ROCKER} position={[0, 0, 0.008]} rotation={[night ? -0.07 : 0.07, 0, 0]}>
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      <LightTouch kind="switch" size={[0.17, 0.17, 0.05]} />
    </group>
  );
}

function WallPlate({ position, rotationY, kind }: { position: [number, number, number]; rotationY: number; kind: "switch" | "socket" }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={makeBox(0.082, 0.082, 0.012, { radius: 0.004 })} castShadow>
        <meshStandardMaterial color="#fbfbfa" roughness={0.35} />
      </mesh>
      {kind === "switch" ? (
        <Rocker />
      ) : (
        <mesh position={[0, 0, 0.0065]}>
          <circleGeometry args={[0.022, 28]} />
          <meshStandardMaterial color="#dddcd8" roughness={0.6} />
        </mesh>
      )}
    </group>
  );
}
