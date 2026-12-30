"use client";

import { useCallback, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { linkTarget, portfolio } from "@/content/portfolio";
import { SERIF, drawText, roundRect, textWidth } from "@/lib/canvasText";
import { useRoomFocus } from "@/lib/roomFocus";
import PaperMaterial from "./PaperMaterial";
import Surface, { type Region } from "./Surface";

const INK = "#241b13";
const B = 0.022;

/** The framed certificate (no glass, its reflections wash out the text): one document at a time, newest first; a click brings the next one. */
export default function CertificateFrame({ w, h, position, rotation }: { w: number; h: number; position: [number, number, number]; rotation: [number, number, number] }) {
  const { place, arrived } = useRoomFocus();
  const active = place === "certificate" && arrived;
  const { title } = portfolio.education;
  // upright phones show only this frame, so what stands in the small frame beside it joins the round
  const upright = useThree((s) => s.size.width < s.size.height);
  const items = useMemo(
    () => [
      ...portfolio.education.items,
      ...(upright ? portfolio.achievements.items.map((n) => ({ kind: portfolio.achievements.title, title: n.title, institution: n.text, period: n.when, gpa: "", url: "" })) : []),
    ],
    [upright],
  );
  const [index, setIndex] = useState(0);
  const item = items[index % items.length];

  const draw = useCallback(
    (g: CanvasRenderingContext2D, W: number, H: number) => {
      const out: Region[] = [];
      g.fillStyle = "#fffdf8";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#a88a55";
      g.lineWidth = 10;
      g.strokeRect(28, 28, W - 56, H - 56);
      g.lineWidth = 2.5;
      g.strokeRect(50, 50, W - 100, H - 100);
      if (!item) return out;
      const pad = 110;
      const tw = W - pad * 2;
      // the frame is much smaller on an upright phone, so the fine print grows there
      const k = upright ? 1.22 : 1;
      drawText(g, item.kind.toUpperCase(), pad, 104, tw, { size: 38 * k, weight: 400, family: SERIF, color: "#80602a", align: "center" });
      let y = drawText(g, item.title, pad, 188, tw, { size: 64 * (upright ? 1.08 : 1), weight: 400, family: SERIF, color: INK, align: "center", line: 1.18 }, 180);
      y = drawText(g, item.institution, pad, y + 24, tw, { size: 46 * k, weight: 400, family: SERIF, color: INK, align: "center" }, 156);
      const small = { size: 40 * k, weight: 400, family: SERIF, color: upright ? INK : "#4f4438", align: "center" as const };
      y = drawText(g, item.period, pad, y + 14, tw, small, 70);
      if (item.gpa) drawText(g, item.gpa, pad, y + 10, tw, small, 70);

      const row = H - 176;
      if (item.url) {
        const href = linkTarget(item.url);
        const s = { size: 36, weight: 500, color: href ? "#3f6f97" : INK };
        const label = href ? "View document" : item.url;
        const lw = Math.min(textWidth(g, label, s), 460);
        drawText(g, label, pad, row + 16, 460, s, 56);
        if (href) out.push({ x: pad - 16, y: row, w: lw + 32, h: 80, label, href });
      }
      if (items.length > 1) {
        const label = `Next ${(index % items.length) + 1}/${items.length} ›`;
        const s = { size: 36, weight: 500, color: INK };
        const bw = textWidth(g, label, s) + 52;
        roundRect(g, W - pad - bw, row, bw, 80, 40, "#f3ecdd", "#cdb583", 2);
        drawText(g, label, W - pad - bw + 26, row + 16, bw, s);
        out.push({ x: W - pad - bw, y: row, w: bw, h: 80, label: "Next document", onSelect: () => setIndex((i) => (i + 1) % items.length) });
      }
      return out;
    },
    [item, index, items.length, upright],
  );

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow position={[0, 0, 0.012]}>
        <boxGeometry args={[w, h, 0.024]} />
        <meshStandardMaterial color="#e2cfb2" roughness={0.5} />
      </mesh>
      <Surface
        size={[w - B * 2, h - B * 2]}
        px={[1152, Math.round((1152 * (h - B * 2)) / (w - B * 2))]}
        position={[0, 0, 0.0255]}
        draw={draw}
        active={active}
        title={title}
        text={item ? [item.kind, item.title, item.institution, item.period, item.gpa ?? ""] : []}
      >
        {(map) => <PaperMaterial map={map} />}
      </Surface>
    </group>
  );
}
