"use client";

import * as THREE from "three";
import { useCallback } from "react";
import { portfolio, type BoardNote } from "@/content/portfolio";
import { drawCover, drawText, roundRect } from "@/lib/canvasText";
import { useRoomFocus } from "@/lib/roomFocus";
import { Mat } from "../materials";
import PaperMaterial from "./PaperMaterial";
import Surface from "./Surface";
import { useImage } from "./useImage";

const INK = "#1f1a15";
/** The wall gets strong light; a slightly darker paper stays white but keeps small type dark. */
const PAPER = new THREE.Color("#bdb9b2");
const CARDS = ["#f6e9b8", "#d9e6ee", "#f1dcd5", "#dbe4d6"];

function Pin({ x, y }: { x: number; y: number }) {
  return (
    <mesh position={[x, y, 0.008]} castShadow>
      <sphereGeometry args={[0.008, 16, 12]} />
      <Mat m="brass" />
    </mesh>
  );
}

/** One extra on coloured paper, such as volunteering. */
function SmallNote({ note, color, position, tilt, w = 0.225 }: { note: BoardNote; color: string; w?: number; position: [number, number, number]; tilt: number }) {
  const draw = useCallback(
    (g: CanvasRenderingContext2D, w: number, h: number) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      const pad = 38;
      let y = drawText(g, note.title, pad, 66, w - pad * 2, { size: 50, weight: 700, color: INK, line: 1.15 }, 122);
      y = drawText(g, note.when, pad, y + 8, w - pad * 2, { size: 38, weight: 600, color: "#5b5147" }, 54);
      drawText(g, note.text, pad, y + 14, w - pad * 2, { size: 45, weight: 600, color: INK, line: 1.25 }, h - y - 14 - 26);
      return [];
    },
    [note, color],
  );
  return (
    <group position={position} rotation={[0, 0, tilt]}>
      <Surface size={[w, 0.27]} px={w > 0.3 ? [w * 1800, 486] : [540, 648]} draw={draw} active={false} title="" text={[]}>
        {(map) => <PaperMaterial map={map} day={PAPER} />}
      </Surface>
      <Pin x={0} y={0.122} />
    </group>
  );
}

/**
 * Bio note, small notes and tool cards pinned to the pegboard (board-local, z = board surface).
 * The monitor hides the board below about y = -0.19 from standing height, so everything to read stays above that.
 */
export default function AboutBoard() {
  const { place, arrived } = useRoomFocus();
  const active = place === "pegboard" && arrived;
  const { title, paragraphs, toolsTitle, tools, notes, photo } = portfolio.about;
  const portrait = useImage(photo);

  const note = useCallback(
    (g: CanvasRenderingContext2D, w: number, h: number) => {
      g.fillStyle = "#fffdf8";
      g.fillRect(0, 0, w, h);
      const pad = 70;
      // the portrait, when there is one, sits in the top right corner
      const pw = portrait ? 236 : 0;
      if (portrait) drawCover(g, portrait, w - pad - pw, 84, pw, 270);
      let y = drawText(g, title, pad, 84, w - pad * 2 - (pw && pw + 34), { size: 68, weight: 700, color: INK, line: 1.15 }, 160);
      g.fillStyle = "#cdb583";
      g.fillRect(pad, y + 20, 120, 5);
      y = Math.max(y + 52, pw && 384);
      const list = paragraphs.filter(Boolean);
      const each = (h - 50 - y) / Math.max(1, list.length);
      for (const p of list) y = drawText(g, p, pad, y, w - pad * 2, { size: 56, weight: 600, color: INK, line: 1.32 }, each - 34) + 34;
      return [];
    },
    [title, paragraphs, portrait],
  );

  const cards = useCallback(
    (g: CanvasRenderingContext2D, w: number) => {
      const list = tools.filter(Boolean).slice(0, 8);
      if (!list.length) return [];
      roundRect(g, 0, 0, w, 74, 8, "#fffdf8");
      drawText(g, toolsTitle, 20, 9, w - 40, { size: 42, weight: 600, color: INK, align: "center" }, 57);
      const cw = (w - 16) / 2;
      list.forEach((t, i) => {
        const x = (i % 2) * (cw + 16);
        const y = 90 + Math.floor(i / 2) * 97;
        roundRect(g, x, y, cw, 81, 8, CARDS[i % CARDS.length]);
        drawText(g, t, x + 14, y + 12, cw - 28, { size: 42, weight: 600, color: INK, align: "center" }, 57);
      });
      return [];
    },
    [tools, toolsTitle],
  );

  return (
    <group position={[0, 0, 0.0105]}>
      <group position={[-0.24, 0.13, 0]}>
        <Surface size={[0.56, 0.6]} px={[1008, 1080]} draw={note} active={active} title={title} text={[...paragraphs, `${toolsTitle}: ${tools.filter(Boolean).join(", ")}`, ...notes.map((n) => [n.title, n.when, n.text].filter(Boolean).join(". "))]}>
          {(map) => <PaperMaterial map={map} day={PAPER} />}
        </Surface>
        <Pin x={0} y={0.278} />
      </group>
      {notes.slice(0, 2).map((n, i) => (
        <SmallNote key={n.title} note={n} color={i ? "#d9e6ee" : "#f1dcd5"} w={notes.length > 1 ? 0.225 : 0.4} position={[notes.length > 1 ? (i ? 0.403 : 0.167) : 0.285, 0.292, 0]} tilt={i ? 0.02 : -0.015} />
      ))}
      <Surface size={[0.46, 0.306]} px={[720, 479]} position={[0.29, -0.015, 0]} draw={cards} active={false} title="" text={[]}>
        {(map) => <PaperMaterial map={map} day={PAPER} cutout />}
      </Surface>
    </group>
  );
}
