"use client";

import { useMemo } from "react";
import { H, HD, HW, LAYOUT } from "@/config/room";
import { makeBox, pillowGeometry } from "@/lib/geometry";
import { artTexture, certificateTexture, type ArtKind } from "@/lib/canvasTextures";
import { mulberry32, range } from "@/lib/random";
import { Mat } from "./materials";
import TrailingPlant from "./TrailingPlant";
import GLBProp from "./GLBProp";
import Books from "./Books";
import Lamp from "./Lamp";

/* ------------------------------------------------------------------ frames */

type FrameProps = {
  w: number;
  h: number;
  kind?: ArtKind | "certificate";
  seed?: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  matted?: boolean;
  glazed?: boolean;
};

export function Frame({ w, h, kind = "mountain", seed = 1, position, rotation = [0, 0, 0], color = "#e2cfb2", matted = true, glazed = matted }: FrameProps) {
  const tex = useMemo(() => (kind === "certificate" ? certificateTexture(seed) : artTexture(kind, seed, (w * 0.8) / (h * 0.8))), [kind, seed, w, h]);
  const b = 0.022;
  const m = matted ? 0.2 : 0;
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow position={[0, 0, 0.012]}>
        <boxGeometry args={[w, h, 0.024]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.0245]}>
        <planeGeometry args={[w - b * 2, h - b * 2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0, 0.0255]}>
        <planeGeometry args={[(w - b * 2) * (1 - m * 0.5), (h - b * 2) * (1 - m * 0.5)]} />
        <meshStandardMaterial map={tex} roughness={0.6} />
      </mesh>
      {glazed && (
        <mesh position={[0, 0, 0.0275]}>
          <planeGeometry args={[w - b * 2, h - b * 2]} />
          <Mat m="glass" />
        </mesh>
      )}
    </group>
  );
}

/* ----------------------------------------------------------- small objects */

export function Candle({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.045, 0]}>
        <cylinderGeometry args={[0.045, 0.04, 0.09, 24]} />
        <Mat m="wax" />
      </mesh>
      <mesh position={[0, 0.045, 0]}>
        <cylinderGeometry args={[0.056, 0.05, 0.1, 24]} />
        <Mat m="glass" />
      </mesh>
      <mesh position={[0, 0.105, 0]} scale={[0.7, 1.4, 0.7]}>
        <sphereGeometry args={[0.009, 10, 10]} />
        <meshBasicMaterial color="#ffd89a" toneMapped={false} />
      </mesh>
    </group>
  );
}

export function DriedFlowers({ position, seed = 3 }: { position: [number, number, number]; seed?: number }) {
  const stems = useMemo(() => {
    const rnd = mulberry32(seed);
    return Array.from({ length: 16 }, () => ({
      rx: range(rnd, -0.45, 0.45),
      rz: range(rnd, -0.45, 0.45),
      len: range(rnd, 0.28, 0.44),
      col: ["#f3ece0", "#e9d3c8", "#dfd3bd", "#d3dccd"][Math.floor(rnd() * 4)],
    }));
  }, [seed]);
  return (
    <group position={position}>
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.05, 0.18, 24]} />
        <Mat m="glass" />
      </mesh>
      {stems.map((s, i) => (
        <group key={i} position={[0, 0.06, 0]} rotation={[s.rz, 0, s.rx]}>
          <mesh position={[0, s.len / 2, 0]}>
            <cylinderGeometry args={[0.0025, 0.0025, s.len, 4]} />
            <meshStandardMaterial color="#b9a98c" roughness={1} />
          </mesh>
          <mesh position={[0, s.len, 0]} scale={[1, 1.4, 1]} castShadow>
            <sphereGeometry args={[0.017, 8, 8]} />
            <meshStandardMaterial color={s.col} roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------- furniture */

export function Dresser() {
  const { x, z, w, l, h } = LAYOUT.dresser;
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      {/* the body stops under the top board: at the same height the two surfaces flickered */}
      <mesh geometry={makeBox(w, h - 0.095, l - 0.03, { radius: 0.006, texSize: 0.8 })} position={[0, (h - 0.095) / 2 + 0.06, 0]} castShadow receiveShadow>
        <Mat m="white" />
      </mesh>
      <mesh geometry={makeBox(w + 0.03, 0.035, l, { radius: 0.006, texSize: 0.8 })} position={[0, h - 0.0175, 0]} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      {[0.2, 0.5, 0.8].map((fz, i) => (
        <group key={i}>
          {[0.2, 0.44, 0.67].map((fy, j) => (
            <group key={j}>
              <mesh position={[w / 2 + 0.008, fy + 0.04, (fz - 0.5) * (l - 0.1) * 1.18 - 0.0]} castShadow>
                <boxGeometry args={[0.014, 0.2, (l - 0.12) / 3 - 0.01]} />
                <Mat m="light" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-0.3, 0, 0.3].flatMap((dz) => [0.24, 0.48, 0.71].map((y) => [dz, y])).map(([dz, y], i) => (
        <mesh key={i} position={[w / 2 + 0.025, y, dz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.025, 12]} />
          <Mat m="brass" />
        </mesh>
      ))}
      {/* top decor */}
      <Books position={[-0.08, h, 0.2]} rotationY={Math.PI / 2} length={0.3} maxH={0.2} minH={0.16} seed={21} stack />
      <Candle position={[0.1, h, -0.02]} />
      <DriedFlowers position={[0.02, h, 0.37]} seed={12} />
      <Frame w={0.2} h={0.26} kind="forest" seed={7} position={[-0.14, h + 0.13, 0.0]} rotation={[-0.12, Math.PI / 2 + 0.3, 0]} color="#ffffff" />
    </group>
  );
}

/** Low bench under the window: linen seat, two cushions, books and baskets underneath. */
export function Console() {
  const { x, z, w, d, h } = LAYOUT.console;
  const cushion = useMemo(() => pillowGeometry(0.36, 0.34, 0.13, { seed: 31, seg: 26, lumpy: 0.14 }), []);
  const cushion2 = useMemo(() => pillowGeometry(0.3, 0.28, 0.12, { seed: 37, seg: 26, lumpy: 0.14 }), []);
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={makeBox(w, 0.03, d, { radius: 0.006, texSize: 0.8 })} position={[0, h - 0.075, 0]} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      <mesh geometry={makeBox(w - 0.02, 0.065, d - 0.02, { radius: 0.028, segments: 5, texSize: 0.8 })} position={[0, h - 0.028, 0]} castShadow receiveShadow>
        <Mat m="linen" />
      </mesh>
      <mesh geometry={makeBox(w - 0.08, 0.025, d - 0.04, { radius: 0.004, texSize: 0.8 })} position={[0, 0.07, 0]} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={makeBox(0.03, h - 0.09, d - 0.03, { radius: 0.004, texSize: 0.8 })} position={[s * (w / 2 - 0.03), (h - 0.09) / 2, 0]} castShadow receiveShadow>
          <Mat m="white" />
        </mesh>
      ))}
      <mesh geometry={cushion} position={[-0.16, h + 0.155, -0.08]} rotation={[-0.32, 0.12, 0.05]} castShadow receiveShadow>
        <Mat m="blush" />
      </mesh>
      <mesh geometry={cushion2} position={[0.05, h + 0.125, -0.02]} rotation={[-0.42, -0.1, -0.08]} castShadow receiveShadow>
        <Mat m="petal" />
      </mesh>
      <Books position={[-0.285, 0.083, 0]} length={0.36} maxH={0.23} minH={0.17} seed={33} fill={0.95} lean />
      <GLBProp name="ceramic_vase_01" height={0.2} position={[0.2, 0.083, 0.02]} />
    </group>
  );
}

/** Peg rail by the door with a canvas tote bag and a straw hat. */
export function PegRail({ position }: { position: [number, number, number] }) {
  const bag = useMemo(() => pillowGeometry(0.34, 0.36, 0.07, { seed: 41, seg: 24, pinch: 0.02, lumpy: 0.25 }), []);
  return (
    <group position={position} rotation={[0, Math.PI, 0]}>
      <mesh geometry={makeBox(0.86, 0.07, 0.018, { radius: 0.005, texSize: 0.8 })} position={[0, 0, 0.009]} castShadow receiveShadow>
        <Mat m="light" />
      </mesh>
      {[-0.32, -0.107, 0.107, 0.32].map((x) => (
        <group key={x} position={[x, 0, 0.018]}>
          <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.008, 0.008, 0.06, 14]} />
            <Mat m="light" />
          </mesh>
          <mesh position={[0, 0, 0.062]} castShadow>
            <sphereGeometry args={[0.014, 18, 14]} />
            <Mat m="light" />
          </mesh>
        </group>
      ))}
      <mesh geometry={bag} position={[-0.107, -0.46, 0.05]} castShadow receiveShadow>
        <Mat m="linen" />
      </mesh>
      {[0.038, 0.062].map((z) => (
        <mesh key={z} position={[-0.107, -0.29, z]} scale={[0.3, 1, 1]} castShadow>
          <torusGeometry args={[0.29, 0.008, 8, 40, Math.PI]} />
          <Mat m="linen" />
        </mesh>
      ))}
      <group position={[0.32, -0.08, 0.05]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.165, 0.17, 0.006, 48]} />
          <Mat m="rope" />
        </mesh>
        <mesh scale={[1, 0.95, 1]} castShadow>
          <sphereGeometry args={[0.09, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Mat m="rope" />
        </mesh>
        <mesh position={[0, 0.018, 0]}>
          <cylinderGeometry args={[0.0925, 0.0945, 0.024, 40, 1, true]} />
          <Mat m="rose" />
        </mesh>
      </group>
    </group>
  );
}

/** Pair of soft slippers beside the bed. */
export function Slippers({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.062, 0, s * 0.02]} rotation={[0, s * -0.1, 0]}>
          <mesh position={[0, 0.01, 0]} scale={[0.047, 0.02, 0.128]} castShadow receiveShadow>
            <cylinderGeometry args={[1, 0.95, 1, 36]} />
            <Mat m="linen" />
          </mesh>
          <mesh position={[0, 0.02, -0.02]} scale={[0.041, 0.006, 0.1]} receiveShadow>
            <sphereGeometry args={[1, 28, 10]} />
            <Mat m="sherpa" />
          </mesh>
          <mesh position={[0, 0.016, 0.05]} rotation={[0.16, 0, 0]} scale={[0.049, 0.05, 0.08]} castShadow receiveShadow>
            <sphereGeometry args={[1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Mat m="blush" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Plain white pot for floor plants whose scan has no pot. */
export function FloorPot({ position, r = 0.17, h = 0.3 }: { position: [number, number, number]; r?: number; h?: number }) {
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 0.8, h, 44]} />
        <Mat m="ceramic" />
      </mesh>
      <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[r - 0.004, 0.009, 10, 44]} />
        <Mat m="ceramic" />
      </mesh>
      <mesh position={[0, h + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r - 0.01, 32]} />
        <Mat m="soil" />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------- wall art */

const BACK_FRAMES: [number, number, number, number, ArtKind, number][] = [
  [-1.34, 1.62, 0.36, 0.48, "botanical", 3],
  [-0.92, 1.7, 0.36, 0.48, "dawn", 2],
  [-0.5, 1.62, 0.36, 0.48, "abstract", 6],
];
const LEFT_FRAMES: [number, number, number, number, ArtKind, number][] = [
  [-1.62, 1.5, 0.28, 0.36, "lake", 6],
  [-1.24, 1.66, 0.34, 0.26, "sea", 8],
  [-1.2, 1.34, 0.26, 0.2, "forest", 9],
  [-0.84, 1.5, 0.28, 0.36, "mountain", 11],
];

export function WallArt() {
  return (
    <group>
      {BACK_FRAMES.map(([x, y, w, h, kind, seed], i) => (
        <Frame key={`b${i}`} w={w} h={h} kind={kind} seed={seed} position={[x, y, -HD + 0.002]} color={i % 2 ? "#ffffff" : "#e2cfb2"} />
      ))}
      {LEFT_FRAMES.map(([z, y, w, h, kind, seed], i) => (
        <Frame key={`l${i}`} w={w} h={h} kind={kind} seed={seed} position={[-HW + 0.002, y, z]} rotation={[0, Math.PI / 2, 0]} color={i % 2 ? "#e2cfb2" : "#ffffff"} />
      ))}
      {/* pair above the dresser */}
      <Frame w={0.4} h={0.54} kind="botanical" seed={8} position={[-1.2, 1.62, HD - 0.002]} rotation={[0, Math.PI, 0]} />
      <Frame w={0.4} h={0.54} kind="lake" seed={2} position={[-0.74, 1.62, HD - 0.002]} rotation={[0, Math.PI, 0]} color="#ffffff" />
      <PegRail position={[0.1, 1.72, HD]} />
      {/* floating shelf over the bed */}
      <group position={[-0.95, 2.18, -HD + 0.1]}>
        <mesh geometry={makeBox(1.1, 0.032, 0.2, { radius: 0.005, texSize: 0.8 })} castShadow receiveShadow>
          <Mat m="light" />
        </mesh>
        <Books position={[-0.22, 0.016, 0]} length={0.36} maxH={0.2} minH={0.15} depth={0.15} seed={44} fill={0.95} />
        <Lamp variant="globe" position={[0.3, 0.016, 0]} scale={0.6} />
        <TrailingPlant position={[-0.4, 0.016, 0.025]} pot={0.07} potH={0.1} strands={[0.34, 0.2, 0.46]} spread={1} crown={18} leafSize={0.075} seed={14} />
      </group>
      {/* plant hanging from the ceiling beside the window */}
      <TrailingPlant position={[-1.42, 1.86, 0.02]} pot={0.1} potH={0.13} cord={H - 1.87} strands={[0.55, 0.85, 0.4, 0.7, 0.95, 0.5, 0.75]} spread={Math.PI} crown={34} leafSize={0.092} seed={2} />
    </group>
  );
}
