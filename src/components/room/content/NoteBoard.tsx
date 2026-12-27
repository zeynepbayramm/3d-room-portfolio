"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { NOTE_BOARD } from "@/config/stops";
import { canvasTexture } from "@/lib/canvasTextures";
import { makeBox } from "@/lib/geometry";
import { PAPERS, openNote, useNotes, type Note, type Paper } from "@/lib/notes";
import { mulberry32, range } from "@/lib/random";
import { useRoomFocus } from "@/lib/roomFocus";
import { Mat, type MatName } from "../materials";

const INK = "#241c18";
/** sheets come and go; the board itself is joined with the furniture */
const LIVE = { live: true };
const HAND = "Caveat";
const { w: W, h: H } = NOTE_BOARD;
const FRAME = 0.024;
const FACE = 0.018; // cork surface, from the back of the board
const SIZE = 0.182;
const PX = 384;
const COLS = 4;
const ROWS = 3;
/** the first place holds the pad for new notes */
const PLACES = COLS * ROWS - 1;
const PINS: MatName[] = ["brass", "rose", "ceramic"];

/** Middle of a place on the board, counted from the top left. */
function spot(i: number): [number, number] {
  const cw = (W - FRAME * 2) / COLS;
  const ch = (H - FRAME * 2) / ROWS;
  return [((i % COLS) - (COLS - 1) / 2) * cw, ((ROWS - 1) / 2 - Math.floor(i / COLS)) * ch - 0.004];
}

const corkTexture = () =>
  canvasTexture("cork", 1024, 768, (g, w, h) => {
    const rnd = mulberry32(19);
    g.fillStyle = "#ead3b4";
    g.fillRect(0, 0, w, h);
    const tones = ["#dcbd97", "#f3e2c8", "#e2c6a1", "#d0ae86", "#f7ead6"];
    for (let i = 0; i < 16000; i++) {
      g.fillStyle = tones[Math.floor(rnd() * tones.length)];
      g.globalAlpha = range(rnd, 0.25, 0.7);
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, range(rnd, 1, 4), range(rnd, 0.8, 2.8), rnd() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  });

/** Sheet hanging from its pin: flat at the top, lower corners lift a little. */
function sheet(size: number, lift: number) {
  const geo = new THREE.PlaneGeometry(size, size, 10, 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const down = 0.5 - p.getY(i) / size;
    const out = Math.abs(p.getX(i) / size) * 2;
    p.setZ(i, lift * down * down * (0.45 + 0.55 * out * out));
  }
  geo.computeVertexNormals();
  return geo;
}

const font = (size: number) => `600 ${size}px ${HAND}, "Segoe Print", cursive`;

/** Wraps at spaces and line breaks; a word wider than the paper is split. */
function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  for (const row of text.split("\n")) {
    let line = "";
    for (const word of row.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width <= max) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const ch of word) {
        if (line && g.measureText(line + ch).width > max) {
          lines.push(line);
          line = "";
        }
        line += ch;
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawPaper(g: CanvasRenderingContext2D, paper: Paper, ring: boolean) {
  g.fillStyle = PAPERS[paper].color;
  g.fillRect(0, 0, PX, PX);
  if (ring) {
    g.strokeStyle = "#2f6fde";
    g.lineWidth = 10;
    g.strokeRect(5, 5, PX - 10, PX - 10);
  }
  g.fillStyle = INK;
  g.textBaseline = "middle";
}

function drawNote(g: CanvasRenderingContext2D, note: Note, ring: boolean) {
  drawPaper(g, note.paper, ring);
  const pad = 26;
  const top = 50;
  const room = PX - top - (note.name ? 66 : 24);
  let size = 58;
  let lines: string[];
  do {
    size -= 2;
    g.font = font(size);
    lines = wrap(g, note.text, PX - pad * 2);
  } while (size > 18 && lines.length * size * 0.96 > room);
  g.textAlign = "left";
  lines.forEach((l, i) => g.fillText(l, pad, top + size * 0.96 * (i + 0.5)));
  if (!note.name) return;
  g.font = font(38);
  g.textAlign = "right";
  g.fillText(note.name, PX - pad, PX - 36, PX - pad * 2);
}

function drawPad(g: CanvasRenderingContext2D, empty: boolean, ring: boolean) {
  drawPaper(g, "pink", ring);
  g.textAlign = "center";
  g.font = font(74);
  g.fillText(empty ? "Leave the" : "Leave me", PX / 2, 132);
  g.fillText(empty ? "first note" : "a note", PX / 2, 200);
  g.beginPath();
  g.arc(PX / 2, 296, 36, 0, 7);
  g.fill();
  g.strokeStyle = PAPERS.pink.color;
  g.lineWidth = 7;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(PX / 2 - 16, 296);
  g.lineTo(PX / 2 + 16, 296);
  g.moveTo(PX / 2, 280);
  g.lineTo(PX / 2, 312);
  g.stroke();
}

type SheetProps = {
  draw: (g: CanvasRenderingContext2D) => void;
  at: [number, number, number];
  tilt: number;
  pin: MatName;
  active: boolean;
  drop?: boolean;
  onOpen: () => void;
};

function Sheet({ draw, at, tilt, pin, active, drop = false, onOpen }: SheetProps) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<THREE.Group>(null);
  const falling = useRef(drop && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1);
  const geo = useMemo(() => sheet(SIZE, 0.014), []);
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = PX;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(
    () => () => {
      map.dispose();
      geo.dispose();
    },
    [map, geo],
  );
  useEffect(() => {
    draw((map.image as HTMLCanvasElement).getContext("2d")!);
    map.needsUpdate = true;
    invalidate();
  }, [draw, map, invalidate]);
  // a sheet taken away while the pointer is on it must not leave the hand cursor behind
  useEffect(() => {
    if (active) return () => void (gl.domElement.style.cursor = "grab");
  }, [active, gl]);

  // a new note comes forward from the visitor and is pressed onto the cork
  useFrame((_, dt) => {
    const g = group.current;
    if (!g || falling.current >= 1) return;
    falling.current = Math.min(1, falling.current + Math.min(dt, 0.05) / 0.7);
    const left = (1 - falling.current) ** 3;
    g.position.z = at[2] + left * 0.3;
    g.rotation.z = tilt + left * 0.35;
    g.scale.setScalar(1 + left * 0.25);
    if (falling.current === 1) gl.shadowMap.needsUpdate = true;
    invalidate();
  });

  return (
    <group ref={group} position={at} rotation={[0, 0, tilt]} userData={LIVE}>
      <mesh
        geometry={geo}
        castShadow
        receiveShadow
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!active) return;
          e.stopPropagation();
          if (e.delta <= 6) onOpen();
        }}
        onPointerOver={(e) => {
          if (!active) return;
          e.stopPropagation();
          gl.domElement.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          if (active) gl.domElement.style.cursor = "grab";
        }}
      >
        <meshLambertMaterial map={map} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, SIZE / 2 - 0.013, 0.007]} castShadow>
        <sphereGeometry args={[0.0075, 16, 12]} />
        <Mat m={pin} />
      </mesh>
    </group>
  );
}

/** Loads the handwriting before anything is written with it; without it the fallback is used. */
function useHand() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    // the extra letters bring in the second font file, for names and notes in other languages
    const done = () => alive && setReady(true);
    document.fonts.load(font(40), "Aa\u011f\u0131\u015f").then(done, done);
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

/** Cork board where visitors pin notes. The newest ones are shown; a new one takes the place of the oldest. */
export default function NoteBoard() {
  const { notes, fresh } = useNotes();
  const { place, arrived } = useRoomFocus();
  const active = place === "notes" && arrived;
  const hand = useHand();
  const [ring, setRing] = useState<string | null>(null);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);

  const shown = notes.slice(-PLACES);
  const first = notes.length - shown.length;

  // shadows are otherwise kept from the first frames
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [notes, gl, invalidate]);

  const empty = !notes.length;
  const padRing = active && ring === "write";
  const pad = useMemo(() => (g: CanvasRenderingContext2D) => drawPad(g, empty, padRing), [empty, padRing, hand]);
  const focus = (id: string) => ({ onFocus: () => setRing(id), onBlur: () => setRing(null) });

  return (
    <group position={[NOTE_BOARD.x, NOTE_BOARD.y, NOTE_BOARD.z]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0, FACE / 2]} receiveShadow>
        <boxGeometry args={[W - FRAME, H - FRAME, FACE]} />
        <meshStandardMaterial map={corkTexture()} color="#e9e4dc" roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={makeBox(W, FRAME, 0.03, { radius: 0.004, texSize: 0.8 })} position={[0, (s * (H - FRAME)) / 2, 0.015]} castShadow receiveShadow>
            <Mat m="light" />
          </mesh>
          <mesh geometry={makeBox(FRAME, H - FRAME * 2, 0.029, { radius: 0.004, texSize: 0.8, grain: "y" })} position={[(s * (W - FRAME)) / 2, 0, 0.0145]} castShadow receiveShadow>
            <Mat m="light" />
          </mesh>
        </group>
      ))}

      {/* two blank sheets under the top one make it a pad */}
      {[0.05, -0.035].map((r, i) => (
        <mesh key={r} position={[...spot(0), FACE + 0.001 + i * 0.001]} rotation={[0, 0, r]} receiveShadow>
          <planeGeometry args={[SIZE, SIZE]} />
          <meshLambertMaterial color={i ? "#fbe4df" : "#f1ebe0"} />
        </mesh>
      ))}
      <Sheet draw={pad} at={[...spot(0), FACE + 0.004]} tilt={0} pin="brass" active={active} onOpen={() => openNote("write")} />
      {shown.map((n, i) => (
        <PinnedNote key={n.id} note={n} place={1 + ((first + i) % PLACES)} active={active} ring={active && ring === n.id} drop={n.id === fresh} hand={hand} />
      ))}

      {active && (
        <Html zIndexRange={[5, 0]}>
          {/* a key press on a button is also a click on the room behind it, which would leave the board */}
          <section className="sr-only" aria-label="Note board" onClick={(e) => e.stopPropagation()}>
            <h2>Note board</h2>
            <button type="button" onClick={() => openNote("write")} {...focus("write")}>
              Leave me a note
            </button>
            {shown.map((n) => (
              <button key={n.id} type="button" onClick={() => openNote(n.id)} {...focus(n.id)}>
                {`${n.name || "Anonymous"}: ${n.text}`}
              </button>
            ))}
          </section>
        </Html>
      )}
    </group>
  );
}

function PinnedNote({ note, place, active, ring, drop, hand }: { note: Note; place: number; active: boolean; ring: boolean; drop: boolean; hand: boolean }) {
  // each note keeps its own slight tilt and pin
  const look = useMemo(() => {
    let seed = 7;
    for (const ch of note.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = mulberry32(seed);
    return { dx: range(rnd, -0.007, 0.007), dy: range(rnd, -0.004, 0.004), tilt: range(rnd, -0.055, 0.055), pin: PINS[Math.floor(rnd() * PINS.length)] };
  }, [note.id]);
  const draw = useMemo(() => (g: CanvasRenderingContext2D) => drawNote(g, note, ring), [note, ring, hand]);
  const [x, y] = spot(place);
  return <Sheet draw={draw} at={[x + look.dx, y + look.dy, FACE + 0.002]} tilt={look.tilt} pin={look.pin} active={active} drop={drop} onOpen={() => openNote(note.id)} />;
}
