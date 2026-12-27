"use client";

import { HW, LAYOUT } from "@/config/room";
import { makeBox } from "@/lib/geometry";
import { Mat, type MatName } from "./materials";
import Books from "./Books";
import Lamp from "./Lamp";
import GLBProp from "./GLBProp";
import TrailingPlant from "./TrailingPlant";
import { Frame } from "./Decor";
import Peonies from "./Peonies";
import AchievementFrame from "./content/AchievementFrame";
import CertificateFrame from "./content/CertificateFrame";


function Board({ w, d, t = 0.03, position, m = "white" }: { w: number; d: number; t?: number; position: [number, number, number]; m?: MatName }) {
  return (
    <mesh geometry={makeBox(w, t, d, { radius: 0.004, texSize: 0.8 })} position={position} castShadow receiveShadow>
      <Mat m={m} />
    </mesh>
  );
}

/** Tall open bookcase on the back wall (centre of the room's back wall, as in the reference). */
export function Bookshelf() {
  const { x, z, w, d, h } = LAYOUT.bookshelf;
  const tops = [0.06, 0.43, 0.8, 1.17, 1.54];
  const bx = -w / 2 + 0.04;
  const bl = w - 0.08;
  return (
    <group position={[x, 0, z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={makeBox(0.03, h, d, { radius: 0.004, texSize: 0.8, grain: "y" })} position={[s * (w / 2 - 0.015), h / 2, 0]} castShadow receiveShadow>
          <Mat m="white" />
        </mesh>
      ))}
      <mesh position={[0, h / 2, -d / 2 + 0.008]} receiveShadow>
        <boxGeometry args={[w - 0.04, h, 0.012]} />
        <Mat m="white" />
      </mesh>
      {[...tops.map((t) => t - 0.015), h - 0.015].map((y, i) => (
        <Board key={i} w={w - 0.03} d={d - 0.008} position={[0, y, 0]} m="light" />
      ))}
      {/* plinth */}
      <Board w={w} d={d} t={0.05} position={[0, 0.025, 0.0]} />

      {/* contents */}
      <Books position={[bx, tops[0], 0.02]} length={bl} seed={1} fill={0.95} lean maxH={0.31} />
      <Books position={[bx, tops[1], 0.02]} length={bl} seed={2} fill={0.62} maxH={0.3} />
      <GLBProp name="potted_plant_04" height={0.2} position={[0.27, tops[1], 0.03]} />
      <Books position={[bx, tops[2], 0.02]} length={bl} seed={3} fill={0.5} maxH={0.3} />
      <Lamp variant="globe" position={[0.27, tops[2], 0.03]} scale={0.75} />
      <Books position={[bx, tops[3], 0.02]} length={bl} seed={4} fill={0.85} lean maxH={0.3} />
      <Books position={[bx, tops[4], -0.045]} length={bl} seed={5} fill={0.38} maxH={0.34} minH={0.24} depth={0.17} />
      <CertificateFrame w={0.3} h={0.24} position={[0.05, tops[4] + 0.12, 0.05]} rotation={[-0.14, 0.15, 0]} />
      <AchievementFrame w={0.185} h={0.24} position={[-0.2, tops[4] + 0.12, 0.1]} rotation={[-0.14, 0.2, 0]} />
      <GLBProp name="potted_plant_02" height={0.34} position={[0.33, tops[4], 0.02]} />
      {/* top */}
      <TrailingPlant position={[-0.335, h, 0.075]} pot={0.082} potH={0.13} strands={[0.42, 0.95, 0.7, 0.3]} spread={1.1} crown={26} seed={3} />
      <Basket position={[0.02, h, 0]} />
      <Frame w={0.2} h={0.26} kind="forest" seed={2} position={[0.55 - 0.3, h + 0.13, 0.04]} rotation={[-0.15, -0.2, 0]} color="#ffffff" />
    </group>
  );
}

/** Two floating shelves with warm LED underlight on the right wall (above the pegboard). */
export function WallShelves() {
  const L = 1.7;
  const D = 0.25;
  const xw = HW - D / 2;
  const zc = LAYOUT.desk.z;
  const Shelf = ({ y, children }: { y: number; children?: React.ReactNode }) => (
    <group position={[xw, y, zc]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh geometry={makeBox(L, 0.035, D, { radius: 0.005, texSize: 0.8 })} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      <mesh position={[0, -0.022, D / 2 - 0.03]}>
        <boxGeometry args={[L - 0.04, 0.006, 0.012]} />
        <Mat m="shade" />
      </mesh>
      <group position={[0, 0.0175, 0]}>{children}</group>
    </group>
  );
  return (
    <group>
      <Shelf y={2.08}>
        <Books position={[-0.8, 0, 0]} length={0.56} seed={51} fill={0.92} maxH={0.25} minH={0.18} depth={0.17} lean />
        <GLBProp name="potted_plant_04" height={0.19} position={[-0.08, 0, 0]} />
        <Frame w={0.2} h={0.16} kind="sea" seed={4} position={[0.2, 0.08, 0.02]} rotation={[-0.12, 0.1, 0]} color="#e2cfb2" />
        <GLBProp name="alarm_clock_01" height={0.1} position={[0.42, 0, 0.02]} rotationY={0.4} />
        <Books position={[0.56, 0, 0]} length={0.24} seed={52} fill={1} maxH={0.22} minH={0.16} depth={0.17} />
      </Shelf>
      <Shelf y={2.4}>
        <Books position={[-0.52, 0, 0]} length={0.42} seed={53} fill={0.92} maxH={0.22} minH={0.16} depth={0.17} lean />
        <GLBProp name="ceramic_vase_01" height={0.2} position={[0.06, 0, 0]} />
        <Books position={[0.2, 0, 0]} length={0.36} seed={54} fill={0.9} maxH={0.22} minH={0.16} depth={0.17} />
        <TrailingPlant position={[-0.7, 0, 0.055]} pot={0.068} potH={0.1} strands={[0.3, 0.52, 0.24]} spread={0.9} crown={18} leafSize={0.072} seed={21} />
        <TrailingPlant position={[0.7, 0, 0.055]} pot={0.068} potH={0.1} strands={[0.22, 0.62, 0.4]} spread={0.9} crown={18} leafSize={0.072} seed={22} />
      </Shelf>
    </group>
  );
}

/** Round woven storage basket with a lid. */
function Basket({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0, 0.009 + i * 0.0165, 0]} rotation={[Math.PI / 2, 0, i * 0.7]} castShadow receiveShadow>
          <torusGeometry args={[0.078 + Math.sin((i / 6) * Math.PI) * 0.008, 0.0095, 8, 36]} />
          <Mat m="rope" />
        </mesh>
      ))}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.078, 0.078, 0.115, 28]} />
        <Mat m="rope" />
      </mesh>
      <mesh position={[0, 0.13, 0]} castShadow>
        <sphereGeometry args={[0.014, 16, 12]} />
        <Mat m="oak" />
      </mesh>
    </group>
  );
}

/** Low open bookcase beside the desk with Zeynep’s toys on top. */
export function LowShelf() {
  const { x, z, w, l, h } = LAYOUT.lowShelf;
  return (
    <group position={[x, 0, z]} rotation={[0, -Math.PI / 2, 0]}>
      {/* local: x along wall (length l), z toward room (width w) */}
      <mesh geometry={makeBox(l, 0.035, w, { radius: 0.005, texSize: 0.8 })} position={[0, h - 0.0175, 0]} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={makeBox(0.03, h - 0.04, w, { radius: 0.004, texSize: 0.8 })} position={[s * (l / 2 - 0.015), (h - 0.04) / 2 + 0.0, 0]} castShadow receiveShadow>
          <Mat m="white" />
        </mesh>
      ))}
      {[0.03, 0.28, 0.52].map((y, i) => (
        <mesh key={i} geometry={makeBox(l - 0.03, 0.025, w - 0.02, { radius: 0.003, texSize: 0.8 })} position={[0, y + 0.0125, 0]} castShadow receiveShadow>
          <Mat m="white" />
        </mesh>
      ))}
      <mesh position={[0, 0.375, -w / 2 + 0.01]} receiveShadow>
        <boxGeometry args={[l - 0.04, 0.72, 0.012]} />
        <Mat m="white" />
      </mesh>
      <Books position={[-l / 2 + 0.05, 0.0425, 0]} length={l - 0.1} seed={61} fill={0.95} maxH={0.22} minH={0.16} depth={0.22} />
      <Books position={[-l / 2 + 0.05, 0.2925, 0]} length={l - 0.1} seed={62} fill={0.7} maxH={0.2} minH={0.15} depth={0.22} lean />
      <Books position={[-l / 2 + 0.05, 0.5425, 0]} length={l - 0.1} seed={63} fill={0.5} maxH={0.2} minH={0.14} depth={0.22} stack />
      <Peonies position={[0, h, -0.02]} />
    </group>
  );
}
