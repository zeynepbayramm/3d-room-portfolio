"use client";

import { useCallback } from "react";
import { portfolio } from "@/content/portfolio";
import { SERIF, drawText } from "@/lib/canvasText";
import { useRoomFocus } from "@/lib/roomFocus";
import PaperMaterial from "./PaperMaterial";
import Surface from "./Surface";

const INK = "#241b13";
const B = 0.014;

/** Small upright frame beside the certificate: awards and events, up to three, all on one page. */
export default function AchievementFrame({ w, h, position, rotation }: { w: number; h: number; position: [number, number, number]; rotation: [number, number, number] }) {
  const { place, arrived } = useRoomFocus();
  const { title, items } = portfolio.achievements;

  const draw = useCallback(
    (g: CanvasRenderingContext2D, W: number, H: number) => {
      g.fillStyle = "#fffdf8";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#a88a55";
      g.lineWidth = 6;
      g.strokeRect(20, 20, W - 40, H - 40);
      const pad = 56;
      const tw = W - pad * 2;
      let y = drawText(g, title.toUpperCase(), pad, 56, tw, { size: 40, weight: 600, family: SERIF, color: "#80602a", align: "center", line: 1.2 }, 100) + 26;
      const list = items.slice(0, 3);
      // a longer text gets more of the page
      const weight = (i: number) => 60 + list[i].title.length * 1.3 + list[i].when.length + list[i].text.length;
      const total = list.reduce((sum, _, i) => sum + weight(i), 0);
      const room = H - 44 - y;
      list.forEach((item, i) => {
        const end = y + (room * weight(i)) / total;
        g.fillStyle = "#cdb583";
        g.fillRect(W / 2 - 50, y, 100, 3);
        y = drawText(g, item.title, pad, y + 20, tw, { size: 54, weight: 700, family: SERIF, color: INK, align: "center", line: 1.15 }, 126);
        y = drawText(g, item.when, pad, y + 6, tw, { size: 40, weight: 600, family: SERIF, color: "#4f4438", align: "center" }, 56);
        drawText(g, item.text, pad, y + 10, tw, { size: 46, weight: 600, family: SERIF, color: INK, align: "center", line: 1.25 }, end - y - 26);
        y = end;
      });
      return [];
    },
    [title, items],
  );

  if (!items.length) return null;
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow position={[0, 0, 0.01]}>
        <boxGeometry args={[w, h, 0.02]} />
        <meshStandardMaterial color="#e2cfb2" roughness={0.5} />
      </mesh>
      <Surface
        size={[w - B * 2, h - B * 2]}
        px={[768, Math.round((768 * (h - B * 2)) / (w - B * 2))]}
        position={[0, 0, 0.0215]}
        draw={draw}
        active={place === "certificate" && arrived}
        title={title}
        text={items.map((n) => [n.title, n.when, n.text].filter(Boolean).join(". "))}
      >
        {(map) => <PaperMaterial map={map} />}
      </Surface>
    </group>
  );
}
