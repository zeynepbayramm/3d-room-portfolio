"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAPTOP, SCREEN_LIFT } from "@/config/laptop";
import { useDesktopTexture } from "@/components/mac/useDesktopTexture";

const { w: W, d: D, corner } = LAPTOP;

type Corners = [tl: number, tr: number, br: number, bl: number];

/** Rounded rectangle around the origin. */
function plate(w: number, h: number, r: number | Corners) {
  const [tl, tr, br, bl] = typeof r === "number" ? [r, r, r, r] : r;
  const x = w / 2;
  const y = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-x + bl, -y);
  s.lineTo(x - br, -y);
  if (br) s.absarc(x - br, -y + br, br, -Math.PI / 2, 0, false);
  s.lineTo(x, y - tr);
  if (tr) s.absarc(x - tr, y - tr, tr, 0, Math.PI / 2, false);
  s.lineTo(-x + tl, y);
  if (tl) s.absarc(-x + tl, y - tl, tl, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + bl);
  if (bl) s.absarc(-x + bl, -y + bl, bl, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Flat face whose texture fills it from edge to edge. */
function face(w: number, h: number, r: number | Corners) {
  const g = new THREE.ShapeGeometry(plate(w, h, r), 10);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

/** Milled plate with softly broken edges, lying in the xy plane, from z = -t to 0. */
function slab(w: number, h: number, t: number, r: number, edge: number) {
  const g = new THREE.ExtrudeGeometry(plate(w - edge * 2, h - edge * 2, r - edge), {
    depth: t - edge * 2,
    bevelThickness: edge,
    bevelSize: edge,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, -t + edge);
  return g;
}

/** Key widths in units, and their labels: US layout. "|" splits an upper and a lower sign. */
const ROWS: [string, number][][] = [
  [["esc", 1.5], ...Array.from({ length: 12 }, (_, i): [string, number] => [`F${i + 1}`, 1]), ["", 1]],
  [..."~|` !|1 @|2 #|3 $|4 %|5 ^|6 &|7 *|8 (|9 )|0 _|- +|=".split(" ").map((k): [string, number] => [k, 1]), ["delete", 1.5]],
  [["tab", 1.5], ..."QWERTYUIOP".split("").map((k): [string, number] => [k, 1]), ["{|[", 1], ["}|]", 1], ["\\", 1]],
  [["caps lock", 1.75], ..."ASDFGHJKL".split("").map((k): [string, number] => [k, 1]), [":|;", 1], [`"|'`, 1], ["return", 1.75]],
  [["shift", 2.25], ..."ZXCVBNM".split("").map((k): [string, number] => [k, 1]), ["<|,", 1], [">|.", 1], ["?|/", 1], ["shift", 2.25]],
  [["fn", 1], ["ctrl", 1], ["alt", 1], ["cmd", 1.25], ["", 5], ["cmd", 1.25], ["alt", 1], ["◀", 1], ["▲|▼", 1], ["▶", 1]],
];
const UNITS = 14.5;
const PITCH = 0.0188;
const KEYS = { w: UNITS * PITCH, d: ROWS.length * PITCH, z: -0.052 };
const GAP = 0.0028;

function eachKey(fn: (label: string, x: number, row: number, units: number) => void) {
  ROWS.forEach((row, r) => {
    let x = 0;
    for (const [label, units] of row) {
      fn(label, x, r, units);
      x += units;
    }
  });
}

/** All keys as one mesh; their tops share one picture with the labels. */
function keysGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  eachKey((_, x, r, units) => {
    const g = new RoundedBoxGeometry(units * PITCH - GAP, 0.0022, PITCH - GAP, 1, 0.0009);
    g.translate((x + units / 2) * PITCH - KEYS.w / 2, 0, (r + 0.5) * PITCH - KEYS.d / 2);
    parts.push(g);
  });
  const g = mergeGeometries(parts)!;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / KEYS.w + 0.5, 0.5 - p.getZ(i) / KEYS.d);
  return g;
}

function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function keysPicture() {
  const u = 92;
  return picture(UNITS * u, ROWS.length * u, (g) => {
    g.fillStyle = "#1c1c1e";
    g.fillRect(0, 0, UNITS * u, ROWS.length * u);
    g.fillStyle = "#e9e9ea";
    g.textAlign = "center";
    g.textBaseline = "middle";
    eachKey((label, x, r, units) => {
      const [top, bottom] = label.split("|");
      const cx = (x + units / 2) * u;
      const cy = (r + 0.5) * u;
      g.font = `500 ${bottom ? 24 : label.length > 1 ? 17 : 34}px system-ui, sans-serif`;
      g.fillText(top, cx, bottom ? cy - 16 : cy + 1);
      if (bottom) g.fillText(bottom, cx, cy + 17);
    });
  });
}

/** Top of the base: brushed aluminium with the speaker holes, and the shade line around the trackpad. */
function deckPicture() {
  const k = 4200;
  return picture(Math.round(W * k), Math.round(D * k), (g) => {
    const w = W * k;
    const h = D * k;
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#6d6e72";
    const pitch = 0.00125 * k;
    const top = h / 2 + (KEYS.z - KEYS.d / 2) * k;
    for (const side of [0, 1]) {
      const x0 = side ? w - 0.0305 * k : 0.0095 * k;
      for (let y = top; y < top + KEYS.d * k; y += pitch)
        for (let x = x0; x < x0 + 0.021 * k; x += pitch) {
          g.beginPath();
          g.arc(x, y, pitch * 0.27, 0, 7);
          g.fill();
        }
    }
  });
}

const TRACKPAD = { w: 0.158, d: 0.097, z: 0.0675 };

function useParts() {
  return useMemo(() => {
    const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2);
    const metal = { color: "#d4d5d8", metalness: 0.45, roughness: 0.36 };
    return {
      base: flat(slab(W, D, LAPTOP.base, corner, 0.0016)),
      deck: flat(face(W - 0.0034, D - 0.0034, corner - 0.0017)),
      well: flat(face(KEYS.w + 0.0036, KEYS.d + 0.0036, 0.0035)),
      keys: keysGeometry(),
      padEdge: flat(face(TRACKPAD.w + 0.0009, TRACKPAD.d + 0.0009, 0.0047)),
      pad: flat(face(TRACKPAD.w, TRACKPAD.d, 0.0042)),
      lid: slab(W, D, LAPTOP.lid, corner, 0.0013),
      glass: face(W - 0.0024, D - 0.0024, corner - 0.001),
      display: face(LAPTOP.screen.w, LAPTOP.screen.h, [LAPTOP.screen.r, LAPTOP.screen.r, 0, 0]),
      aluminium: new THREE.MeshStandardMaterial(metal),
      deckMetal: new THREE.MeshStandardMaterial({ ...metal, map: deckPicture() }),
      padGlass: new THREE.MeshStandardMaterial({ color: "#d0d1d4", metalness: 0.3, roughness: 0.24 }),
      dark: new THREE.MeshStandardMaterial({ color: "#121213", roughness: 0.6 }),
      bezel: new THREE.MeshStandardMaterial({ color: "#060607", roughness: 0.16 }),
      keycap: new THREE.MeshStandardMaterial({ map: keysPicture(), roughness: 0.52 }),
    };
  }, []);
}

/** Reverses the ACES tone mapping applied at the very end, so the screen keeps its own colours and matches the live desktop laid over it. */
const UNTONE = /* glsl */ `
vec3 untone(vec3 c) {
  c = min(c, vec3(0.93));
  mat3 outInv = inverse(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602));
  mat3 inInv = inverse(mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777));
  vec3 y = clamp(outInv * c, 0.0, 0.99);
  vec3 a = 1.0 - 0.983729 * y;
  vec3 b = 0.0245786 - 0.4329510 * y;
  vec3 v = (-b + sqrt(b * b + 4.0 * a * (0.000090537 + 0.238081 * y))) / (2.0 * a);
  return max(inInv * v, 0.0) * 0.6;
}`;

function useScreenMaterial() {
  const map = useDesktopTexture();
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [map, invalidate]);
  return useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\n${UNTONE}`)
        .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = untone(diffuseColor.rgb);");
    };
    return m;
  }, [map]);
}

/** Open laptop. What runs on its screen is in components/mac. */
export default function Laptop() {
  const p = useParts();
  const screen = useScreenMaterial();
  const { base, hinge, tilt } = LAPTOP;
  const foot = 0.0014;
  const top = foot + base;
  return (
    <group position={LAPTOP.position} rotation={[0, LAPTOP.turn, 0]}>
      <mesh geometry={p.base} material={p.aluminium} position={[0, top, 0]} castShadow receiveShadow />
      <group userData={{ fine: true }}>
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} material={p.dark} position={[sx * (W / 2 - 0.03), foot / 2, sz * (D / 2 - 0.025)]}>
              <cylinderGeometry args={[0.008, 0.007, foot, 20]} />
            </mesh>
          )),
        )}
        <mesh geometry={p.deck} material={p.deckMetal} position={[0, top + 0.0002, 0]} receiveShadow />
        <mesh geometry={p.well} material={p.dark} position={[0, top + 0.0005, KEYS.z]} receiveShadow />
        <mesh geometry={p.keys} material={p.keycap} position={[0, top + 0.0011, KEYS.z]} receiveShadow />
        <mesh geometry={p.padEdge} material={p.dark} position={[0, top + 0.0005, TRACKPAD.z]} />
        <mesh geometry={p.pad} material={p.padGlass} position={[0, top + 0.0008, TRACKPAD.z]} receiveShadow />
        {/* finger notch at the front, ports on the sides */}
        <mesh material={p.dark} position={[0, top - 0.0008, D / 2 - 0.0002]}>
          <boxGeometry args={[0.052, 0.0012, 0.0012]} />
        </mesh>
        {[-0.085, -0.066, -0.047].map((z) => (
          <mesh key={z} material={p.dark} position={[-W / 2, foot + base / 2, z]}>
            <boxGeometry args={[0.0006, 0.0028, 0.009]} />
          </mesh>
        ))}
        <mesh material={p.dark} position={[W / 2, foot + base / 2, -0.07]}>
          <boxGeometry args={[0.0006, 0.0046, 0.015]} />
        </mesh>
      </group>
      <mesh material={p.dark} position={[0, hinge.y - 0.0006, hinge.z - 0.001]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.0036, 0.0036, W * 0.78, 16]} />
      </mesh>
      <group position={[0, hinge.y, hinge.z]} rotation={[-tilt, 0, 0]}>
        <mesh geometry={p.lid} material={p.aluminium} position={[0, D / 2 + 0.001, 0]} castShadow receiveShadow />
        <mesh geometry={p.glass} material={p.bezel} position={[0, D / 2 + 0.001, 0.0003]} />
        <mesh geometry={p.display} material={screen} position={[0, LAPTOP.screen.fromHinge + LAPTOP.screen.h / 2, SCREEN_LIFT]} userData={{ live: true }} />
      </group>
      {/* light of the screen on the keys and the desk */}
      <pointLight position={[0, 0.16, 0.12]} color="#fff1f2" intensity={0.07} distance={1.1} decay={2} />
    </group>
  );
}
