"use client";

import { useCallback } from "react";
import * as THREE from "three";
import { linkTarget, portfolio, type ContactLink } from "@/content/portfolio";
import { drawText, roundRect } from "@/lib/canvasText";
import { useRoomFocus } from "@/lib/roomFocus";
import Surface, { type Region } from "./Surface";

const GLOW = new THREE.Color().setScalar(1.32);

const TILE: Record<ContactLink["kind"], { color: string; glyph: string }> = {
  email: { color: "#d98f7f", glyph: "@" },
  linkedin: { color: "#5f8fb5", glyph: "in" },
  github: { color: "#4b4844", glyph: "</>" },
  cv: { color: "#8aa383", glyph: "CV" },
};

/** Contact links as rows on the phone; the screen is dark until the visitor comes close. */
export default function PhoneScreen() {
  const { place, arrived } = useRoomFocus();
  const on = place === "phone";
  const active = on && arrived;
  const { title, text, links } = portfolio.contact;

  const draw = useCallback(
    (g: CanvasRenderingContext2D, w: number, h: number) => {
      const out: Region[] = [];
      if (!on) {
        g.fillStyle = "#23211f";
        g.fillRect(0, 0, w, h);
        return out;
      }
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#dfe9f1");
      bg.addColorStop(1, "#f8efe9");
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      roundRect(g, w / 2 - 70, 24, 140, 30, 15, "#23211f");
      let y = drawText(g, title, 48, 104, w - 96, { size: 62, weight: 700, color: "#2f2a25", line: 1.15 }, 140);
      y = drawText(g, text, 48, y + 18, w - 96, { size: 36, weight: 500, color: "#3a342d", line: 1.35 }, 190);
      y = Math.max(y + 36, 390);
      const list = links.filter((l) => l.value);
      const step = Math.min(182, (h - 60 - y) / Math.max(1, list.length));
      for (const l of list) {
        const href = linkTarget(l.value);
        const rh = step - 22;
        const icon = rh - 44;
        roundRect(g, 36, y, w - 72, rh, 30, "rgba(255,255,255,0.85)");
        roundRect(g, 58, y + 22, icon, icon, 26, TILE[l.kind].color);
        drawText(g, TILE[l.kind].glyph, 58, y + rh / 2 - 27, icon, { size: 40, weight: 700, color: "#ffffff", align: "center" });
        const tx = 58 + icon + 26;
        drawText(g, l.label, tx, y + rh / 2 - 52, w - tx - 56, { size: 38, weight: 600, color: "#2f2a25" }, 52);
        const shown = href && l.kind === "cv" ? "Open PDF" : href && l.kind === "linkedin" ? "Open profile" : l.value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
        drawText(g, shown, tx, y + rh / 2 + 4, w - tx - 56, { size: 31, weight: 500, color: "#3f3931" }, 40);
        if (href) out.push({ x: 36, y, w: w - 72, h: rh, label: l.label, href });
        y += step;
      }
      return out;
    },
    [on, title, text, links],
  );

  return (
    <Surface size={[0.064, 0.133]} px={[640, 1330]} position={[-0.0064, 0, 0]} rotation={[0, -Math.PI / 2, 0]} draw={draw} active={active} title={title} text={[text]}>
      {(map) => (on ? <meshBasicMaterial key="on" map={map} color={GLOW} /> : <meshStandardMaterial key="off" map={map} roughness={0.25} />)}
    </Surface>
  );
}
