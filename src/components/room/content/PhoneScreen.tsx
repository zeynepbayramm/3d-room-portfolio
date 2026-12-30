"use client";

import { useCallback } from "react";
import * as THREE from "three";
import { linkTarget, portfolio, type ContactLink } from "@/content/portfolio";
import { PHONE } from "@/config/stops";
import { drawText, roundRect } from "@/lib/canvasText";
import { useRoomFocus } from "@/lib/roomFocus";
import { clockText } from "../../mac/metrics";
import { useNow } from "../../mac/useDesktopTexture";
import { wallpaper } from "../../mac/wallpapers";
import Surface, { type Region } from "./Surface";

const GLOW = new THREE.Color().setScalar(1.22);
const INK = "#1f1826";
const SOFT = "#3d3445";

/** black edge around the picture, frame included (m) */
const EDGE = 0.0041;
const SIZE: [number, number] = [PHONE.w - EDGE * 2, PHONE.h - EDGE * 2];
const W = 768;
const PX: [number, number] = [W, Math.round((W * SIZE[1]) / SIZE[0])];

type Kind = ContactLink["kind"];
const TILE: Record<Kind, [string, string]> = {
  email: ["#ee9a90", "#cf5f63"],
  linkedin: ["#6fa5d8", "#2f6aa8"],
  github: ["#6a6072", "#2b2632"],
  cv: ["#8fbf9c", "#4a8763"],
};

/** White line drawings on the tiles, on a 24 × 24 grid. */
function glyph(g: CanvasRenderingContext2D, kind: Kind, x: number, y: number, size: number) {
  g.save();
  g.translate(x, y);
  g.scale(size / 24, size / 24);
  g.strokeStyle = g.fillStyle = "#ffffff";
  g.lineWidth = 1.7;
  g.lineCap = g.lineJoin = "round";
  if (kind === "linkedin") {
    g.font = "700 15px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("in", 12, 12);
  } else {
    const line = {
      email: "M5.2 6.5h13.6a1.4 1.4 0 0 1 1.4 1.4v8.2a1.4 1.4 0 0 1-1.4 1.4H5.2a1.4 1.4 0 0 1-1.4-1.4V7.9a1.4 1.4 0 0 1 1.4-1.4zM4.3 7.2 12 13l7.7-5.8",
      github: "M8.4 7.5 4 12l4.4 4.500M15.6 7.5 20 12l-4.4 4.500M13.3 6.200l-2.6 11.6",
      cv: "M7.3 4h6.500l4 4v10.700A1.3 1.3 0 0 1 16.5 20H7.300A1.3 1.3 0 0 1 6 18.700V5.300A1.3 1.3 0 0 1 7.3 4zM13.6 4.200v4h4M9 12.200h6M9 15.600h4.2",
    }[kind];
    g.stroke(new Path2D(line));
  }
  g.restore();
}

/** Signal, wifi and battery at the right end of the status bar. */
function status(g: CanvasRenderingContext2D, right: number, mid: number) {
  g.fillStyle = g.strokeStyle = INK;
  g.lineCap = "round";
  roundRect(g, right - 50, mid - 12, 44, 24, 8, undefined, INK, 3);
  roundRect(g, right - 45, mid - 7, 27, 14, 4, INK);
  roundRect(g, right - 3, mid - 5, 4, 10, 2, INK);
  g.lineWidth = 4.5;
  for (const r of [9, 18]) {
    g.beginPath();
    g.arc(right - 84, mid + 10, r, -Math.PI * 0.76, -Math.PI * 0.24);
    g.stroke();
  }
  g.beginPath();
  g.arc(right - 84, mid + 9, 3.4, 0, Math.PI * 2);
  g.fill();
  [7, 12, 17, 22].forEach((h, i) => roundRect(g, right - 150 + i * 9, mid + 11 - h, 6, h, 2.5, INK));
}

/** Contact links as a card of rows on the phone. The screen is always lit, so nothing is redrawn on the way there. */
export default function PhoneScreen() {
  const { place, arrived } = useRoomFocus();
  const active = place === "phone" && arrived;
  const time = clockText(useNow(active), true);
  const { title, text, links } = portfolio.contact;

  const draw = useCallback(
    (g: CanvasRenderingContext2D, w: number, h: number) => {
      const out: Region[] = [];
      // a tall cut of the laptop's picture, veiled so the text on it stays easy to read
      const paper = wallpaper("dawn");
      const cut = (paper.height * w) / h;
      g.drawImage(paper, paper.width * 0.3, 0, cut, paper.height, 0, 0, w, h);
      const veil = g.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, "rgba(255,250,250,0.34)");
      veil.addColorStop(0.36, "rgba(255,250,250,0.2)");
      veil.addColorStop(1, "rgba(255,250,250,0)");
      g.fillStyle = veil;
      g.fillRect(0, 0, w, h);

      drawText(g, time, 62, 38, 220, { size: 34, weight: 700, color: INK, line: 1.2 });
      status(g, w - 62, 59);
      g.fillStyle = "#08080a";
      g.beginPath();
      g.arc(w / 2, 56, 19, 0, Math.PI * 2);
      g.fill();

      const m = 56;
      let y = drawText(g, title, m, 168, w - m * 2, { size: 86, weight: 700, color: INK, line: 1.1 }, 190);
      y = drawText(g, text, m, y + 22, w - m * 2, { size: 42, weight: 600, color: SOFT, line: 1.36 }, 290);

      // one frosted card, one row per link
      const list = links.filter((l) => l.value);
      const pad = 34;
      const top = Math.max(y + 48, 590);
      const row = Math.min(216, (h - 92 - top) / Math.max(1, list.length));
      g.shadowColor = "rgba(70,40,70,0.28)";
      g.shadowBlur = 46;
      g.shadowOffsetY = 16;
      roundRect(g, pad, top, w - pad * 2, row * list.length, 58, "rgba(255,255,255,0.88)");
      g.shadowColor = "transparent";
      g.shadowBlur = g.shadowOffsetY = 0;
      list.forEach((l, i) => {
        const at = top + i * row;
        const mid = at + row / 2;
        const href = linkTarget(l.value);
        const icon = Math.min(124, row - 56);
        const ix = pad + 32;
        const tx = ix + icon + 32;
        const right = w - pad - 44;
        if (i) {
          g.fillStyle = "rgba(70,50,80,0.14)";
          g.fillRect(tx, at, right + 12 - tx, 2);
        }
        const [light, deep] = TILE[l.kind];
        const paint = g.createLinearGradient(ix, mid - icon / 2, ix + icon * 0.4, mid + icon / 2);
        paint.addColorStop(0, light);
        paint.addColorStop(1, deep);
        g.beginPath();
        g.roundRect(ix, mid - icon / 2, icon, icon, icon * 0.29);
        g.fillStyle = paint;
        g.fill();
        glyph(g, l.kind, ix + icon * 0.17, mid - icon * 0.33, icon * 0.66);
        drawText(g, l.label, tx, mid - 60, right - 30 - tx, { size: 48, weight: 650, color: INK, line: 1.25 }, 62);
        const shown = href && l.kind === "cv" ? "Open PDF" : href && l.kind === "linkedin" ? "Open profile" : l.value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
        drawText(g, shown, tx, mid + 6, right - 16 - tx, { size: 38, weight: 600, color: SOFT, line: 1.3 }, 50);
        if (href) {
          g.strokeStyle = "#8f8397";
          g.lineWidth = 6;
          g.lineCap = g.lineJoin = "round";
          g.beginPath();
          g.moveTo(right - 6, mid - 15);
          g.lineTo(right + 9, mid);
          g.lineTo(right - 6, mid + 15);
          g.stroke();
          out.push({ x: pad + 10, y: at + 10, w: w - pad * 2 - 20, h: row - 20, label: l.label, href });
        }
      });
      roundRect(g, w / 2 - 118, h - 34, 236, 9, 5, "rgba(42,34,48,0.75)");
      return out;
    },
    [time, title, text, links],
  );

  return (
    <Surface size={SIZE} px={PX} corner={0.0074} position={[0, 0, PHONE.d / 2 - 0.0001]} draw={draw} active={active} title={title} text={[text]}>
      {(map) => <meshBasicMaterial map={map} color={GLOW} />}
    </Surface>
  );
}
