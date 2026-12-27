import * as THREE from "three";
import { mulberry32, range } from "./random";

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

const cache = new Map<string, THREE.CanvasTexture>();

/** Creates (and caches) an sRGB CanvasTexture from a 2D drawing routine. */
export function canvasTexture(key: string, w: number, h: number, draw: Draw, { repeat = false } = {}) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

/* ------------------------------------------------------------------ fabrics */

/** Cocoa and cream gingham for the teddy's bow; one tile = two checks. */
export function ginghamTexture() {
  return canvasTexture(
    "gingham",
    64,
    64,
    (g, w, h) => {
      g.fillStyle = "#f4ead9";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(74,52,42,0.62)";
      g.fillRect(0, 0, w / 2, h);
      g.fillRect(0, 0, w, h / 2);
    },
    { repeat: true }
  );
}

/** Very pale sage and sky check on white cotton. */
export function plaidTexture(variant: "green" | "red" = "green") {
  return canvasTexture(
    `plaid-${variant}`,
    512,
    512,
    (g, w, h) => {
      const base = variant === "green" ? "#fcfbf8" : "#fcf8f5";
      const band = variant === "green" ? "rgba(185,199,180,0.42)" : "rgba(232,184,180,0.5)";
      const band2 = variant === "green" ? "rgba(185,199,180,0.3)" : "rgba(232,184,180,0.38)";
      const thin = variant === "green" ? "rgba(189,208,222,0.8)" : "rgba(211,196,214,0.8)";
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const cell = w / 2;
      for (let o = 0; o < w; o += cell) {
        // wide bands (warp & weft)
        g.fillStyle = band;
        g.fillRect(o + cell * 0.08, 0, cell * 0.36, h);
        g.fillRect(0, o + cell * 0.08, w, cell * 0.36);
        g.fillStyle = band2;
        g.fillRect(o + cell * 0.18, 0, cell * 0.14, h);
        g.fillRect(0, o + cell * 0.18, w, cell * 0.14);
        // thin accent lines
        g.fillStyle = thin;
        g.fillRect(o + cell * 0.7, 0, cell * 0.03, h);
        g.fillRect(0, o + cell * 0.7, w, cell * 0.03);
        g.fillStyle = "rgba(245,236,214,0.5)";
        g.fillRect(o + cell * 0.86, 0, cell * 0.015, h);
        g.fillRect(0, o + cell * 0.86, w, cell * 0.015);
      }
      // twill weave noise
      const rnd = mulberry32(11);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
        const x = rnd() * w;
        const y = rnd() * h;
        g.fillRect(x, y, 3, 1);
      }
    },
    { repeat: true }
  );
}

/* --------------------------------------------------------------- artwork */

const PALETTES = [
  { sky: ["#dfe8ef", "#eef1f2", "#f8efe8"], hills: ["#b8c5cd", "#94a5ae"], sun: "#ffffff" },
  { sky: ["#fbeee6", "#f6e1d6", "#efd2c6"], hills: ["#d4b6aa", "#b59a90"], sun: "#ffffff" },
  { sky: ["#e6eef0", "#f1f4f0", "#fbf8f0"], hills: ["#b9c8bb", "#92a594"], sun: "#ffffff" },
  { sky: ["#d9e5ea", "#e6eeef", "#f3f6f5"], hills: ["#a9bcc2", "#84999f"], sun: "#ffffff" },
  { sky: ["#f6f0e6", "#f1e7d8", "#eadbc8"], hills: ["#cdbba4", "#ab9a85"], sun: "#ffffff" },
];

function skyGradient(g: CanvasRenderingContext2D, w: number, h: number, cols: string[]) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c));
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
}

function ridge(g: CanvasRenderingContext2D, w: number, h: number, baseY: number, amp: number, color: string, rnd: () => number, jag = 6) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, h);
  let y = baseY;
  for (let x = 0; x <= w; x += w / 40) {
    y = baseY - Math.abs(Math.sin(x / w * jag + rnd())) * amp - rnd() * amp * 0.25;
    g.lineTo(x, y);
  }
  g.lineTo(w, h);
  g.fill();
}

function pines(g: CanvasRenderingContext2D, w: number, h: number, baseY: number, color: string, rnd: () => number, n = 26) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = rnd() * w;
    const th = range(rnd, h * 0.08, h * 0.2);
    const tw = th * 0.32;
    const y = baseY + rnd() * h * 0.06;
    g.beginPath();
    g.moveTo(x, y - th);
    g.lineTo(x + tw / 2, y);
    g.lineTo(x - tw / 2, y);
    g.fill();
  }
  g.fillRect(0, baseY + h * 0.04, w, h);
}

function grain(g: CanvasRenderingContext2D, w: number, h: number, seed: number, a = 0.05) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < (w * h) / 40; i++) {
    g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
  }
}

export type ArtKind = "mountain" | "lake" | "city" | "sea" | "forest" | "botanical" | "dawn" | "abstract";

/** Painterly landscape / photo prints for the gallery walls (seeded, deterministic). */
export function artTexture(kind: ArtKind, seed: number, aspect = 0.75) {
  const w = 384;
  const h = Math.round(w / aspect);
  return canvasTexture(`art-${kind}-${seed}-${aspect}`, w, h, (g) => {
    const rnd = mulberry32(seed * 97 + 13);
    const p = PALETTES[seed % PALETTES.length];
    switch (kind) {
      case "dawn": {
        skyGradient(g, w, h, ["#dbe5ec", "#eaf0f2", "#fbf6ef"]);
        for (let i = 0; i < 160; i++) {
          g.fillStyle = `rgba(255,255,255,${range(rnd, 0.3, 0.9)})`;
          const r = rnd() * 1.4;
          g.beginPath();
          g.arc(rnd() * w, rnd() * h * 0.6, r, 0, 7);
          g.fill();
        }
        g.fillStyle = "#ffffff";
        g.shadowColor = "#ffffff";
        g.shadowBlur = 30;
        g.beginPath();
        g.arc(w * 0.68, h * 0.2, w * 0.07, 0, 7);
        g.fill();
        g.shadowBlur = 0;
        ridge(g, w, h, h * 0.68, h * 0.18, "#c4d0d8", rnd, 3);
        ridge(g, w, h, h * 0.75, h * 0.1, "#a3b4be", rnd, 5);
        pines(g, w, h, h * 0.84, "#7f949c", rnd, 34);
        break;
      }
      case "city": {
        skyGradient(g, w, h, ["#e3ebf0", "#f2efec", "#f7e6dc"]);
        g.fillStyle = "#b4bfc6";
        for (let x = 0; x < w; ) {
          const bw = range(rnd, 14, 40);
          const bh = range(rnd, h * 0.15, h * 0.55);
          g.fillRect(x, h - bh, bw, bh);
          for (let wy = h - bh + 6; wy < h - 6; wy += 9)
            for (let wx = x + 4; wx < x + bw - 4; wx += 7)
              if (rnd() > 0.55) {
                g.fillStyle = `rgba(255,255,255,0.75)`;
                g.fillRect(wx, wy, 3, 4);
                g.fillStyle = "#b4bfc6";
              }
          x += bw + 2;
        }
        break;
      }
      case "sea": {
        skyGradient(g, w, h * 0.6, p.sky);
        g.fillStyle = p.sun;
        g.beginPath();
        g.arc(w * 0.5, h * 0.55, w * 0.09, 0, 7);
        g.fill();
        const sea = g.createLinearGradient(0, h * 0.58, 0, h);
        sea.addColorStop(0, p.hills[0]);
        sea.addColorStop(1, p.hills[1]);
        g.fillStyle = sea;
        g.fillRect(0, h * 0.58, w, h);
        for (let i = 0; i < 40; i++) {
          g.fillStyle = "rgba(255,230,190,0.35)";
          g.fillRect(w * 0.5 - range(rnd, 10, 60), h * 0.6 + rnd() * h * 0.35, range(rnd, 8, 50), 1.5);
        }
        break;
      }
      case "lake": {
        skyGradient(g, w, h, p.sky);
        ridge(g, w, h, h * 0.5, h * 0.22, p.hills[0], rnd, 4);
        pines(g, w, h, h * 0.58, p.hills[1], rnd, 30);
        const lake = g.createLinearGradient(0, h * 0.64, 0, h);
        lake.addColorStop(0, p.sky[1]);
        lake.addColorStop(1, p.hills[1]);
        g.fillStyle = lake;
        g.fillRect(0, h * 0.64, w, h);
        break;
      }
      case "forest": {
        skyGradient(g, w, h, ["#f7f8f4", "#e6ede4", "#cfdccd"]);
        for (let layer = 0; layer < 3; layer++)
          pines(g, w, h, h * (0.55 + layer * 0.12), ["#c6d3c3", "#a3b6a0", "#7f967d"][layer], rnd, 22);
        break;
      }
      case "botanical": {
        g.fillStyle = "#fbfaf6";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#7d917a";
        g.lineWidth = 2.2;
        g.beginPath();
        g.moveTo(w / 2, h * 0.9);
        g.bezierCurveTo(w * 0.45, h * 0.6, w * 0.55, h * 0.35, w * 0.5, h * 0.1);
        g.stroke();
        for (let i = 0; i < 9; i++) {
          const t = 0.15 + i * 0.085;
          const y = h * (0.9 - t * 0.85);
          const side = i % 2 ? 1 : -1;
          g.fillStyle = i % 3 ? "#92a88d" : "#b4c4a6";
          g.beginPath();
          g.ellipse(w / 2 + side * w * 0.12, y, w * 0.12, w * 0.045, side * 0.5, 0, 7);
          g.fill();
        }
        break;
      }
      case "abstract": {
        g.fillStyle = "#fbf9f5";
        g.fillRect(0, 0, w, h);
        const cols = ["#ecd2cb", "#e6dccb", "#c3d0bf", "#bdd0de", "#f1e6da"];
        for (let i = 0; i < 5; i++) {
          g.fillStyle = cols[(i + seed) % cols.length];
          g.beginPath();
          g.arc(range(rnd, w * 0.2, w * 0.8), range(rnd, h * 0.2, h * 0.8), range(rnd, w * 0.12, w * 0.3), range(rnd, 0, 3), range(rnd, 3.5, 7));
          g.fill();
        }
        break;
      }
      default: {
        // mountain
        skyGradient(g, w, h, p.sky);
        g.fillStyle = p.sun;
        g.beginPath();
        g.arc(w * range(rnd, 0.25, 0.75), h * 0.25, w * 0.06, 0, 7);
        g.fill();
        ridge(g, w, h, h * 0.55, h * 0.28, p.hills[0], rnd, 3);
        // snow caps
        ridge(g, w, h, h * 0.72, h * 0.12, p.hills[1], rnd, 7);
        pines(g, w, h, h * 0.86, "#8a9b93", rnd, 18);
      }
    }
    grain(g, w, h, seed);
  });
}

/** Simple framed certificate (cream paper, ornate border, title + lines). */
export function certificateTexture(seed = 1) {
  return canvasTexture(`cert-${seed}`, 512, 384, (g, w, h) => {
    g.fillStyle = "#fffdf8";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#a88a55";
    g.lineWidth = 6;
    g.strokeRect(16, 16, w - 32, h - 32);
    g.lineWidth = 1.5;
    g.strokeRect(28, 28, w - 56, h - 56);
    g.fillStyle = "#3b3026";
    g.font = "bold 34px Georgia, serif";
    g.textAlign = "center";
    g.fillText("CERTIFICATE", w / 2, 100);
    g.font = "18px Georgia, serif";
    g.fillText("of achievement", w / 2, 130);
    g.fillStyle = "rgba(59,48,38,0.55)";
    for (let i = 0; i < 4; i++) g.fillRect(w * 0.2, 180 + i * 28, w * 0.6, 3);
    g.fillStyle = "#b5523b";
    g.beginPath();
    g.arc(w * 0.78, h * 0.78, 26, 0, 7);
    g.fill();
  });
}

/* --------------------------------------------------------------- screens */

/** Mountain-at-dusk wallpaper for the monitor (like the reference). */
export function monitorWallpaper() {
  return canvasTexture("monitor", 1024, 576, (g, w, h) => {
    const rnd = mulberry32(5);
    skyGradient(g, w, h, ["#a9c6e6", "#cfdcee", "#f3dfe0", "#fbeee2"]);
    g.fillStyle = "rgba(255,240,220,0.9)";
    for (let i = 0; i < 60; i++) g.fillRect(rnd() * w, rnd() * h * 0.35, 1.2, 1.2);
    // snowy peak
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(w * 0.28, h * 0.72);
    g.lineTo(w * 0.52, h * 0.2);
    g.lineTo(w * 0.78, h * 0.72);
    g.fill();
    g.fillStyle = "#cfdaea";
    g.beginPath();
    g.moveTo(w * 0.52, h * 0.2);
    g.lineTo(w * 0.6, h * 0.45);
    g.lineTo(w * 0.78, h * 0.72);
    g.lineTo(w * 0.55, h * 0.72);
    g.fill();
    ridge(g, w, h, h * 0.74, h * 0.1, "#a9b9cf", rnd, 5);
    pines(g, w, h, h * 0.86, "#7f94a3", rnd, 70);
    // dock bar
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.fillRect(w * 0.36, h - 34, w * 0.28, 24);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = ["#e6a96b", "#7fb1d9", "#9ad49a", "#e38a8a"][i % 4];
      g.fillRect(w * 0.37 + i * 34, h - 30, 18, 16);
    }
  });
}

/** Bright, slightly hazy morning seen through the window. */
export function windowDayTexture() {
  return canvasTexture("window-day", 512, 512, (g, w, h) => {
    const rnd = mulberry32(21);
    skyGradient(g, w, h, ["#cfe4f5", "#e4f0f9", "#f7fafb", "#ffffff"]);
    // clouds: many soft overlapping puffs
    for (let c = 0; c < 6; c++) {
      const cx = rnd() * w;
      const cy = range(rnd, h * 0.1, h * 0.42);
      for (let i = 0; i < 16; i++) {
        const x = cx + range(rnd, -80, 80);
        const y = cy + range(rnd, -12, 12);
        const r = range(rnd, 16, 44);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, "rgba(255,255,255,0.35)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    // hazy tree line, out of focus
    g.filter = "blur(7px)";
    ["#dfe9df", "#cbdccb", "#b3cbb2"].forEach((col, l) => {
      g.fillStyle = col;
      for (let i = 0; i < 26; i++) {
        g.beginPath();
        g.arc(rnd() * w, h * (0.76 + l * 0.09) + range(rnd, -10, 14), range(rnd, 24, 52), 0, 7);
        g.fill();
      }
      g.fillRect(0, h * (0.8 + l * 0.09), w, h);
    });
    g.filter = "none";
  });
}

/** The same view after dark: moon, a few stars, distant lit windows between the trees. */
export function windowNightTexture() {
  return canvasTexture("window-night", 512, 512, (g, w, h) => {
    const rnd = mulberry32(33);
    skyGradient(g, w, h, ["#0d1630", "#1a2748", "#2f3f66", "#4a5678"]);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(255,255,255,${range(rnd, 0.25, 0.8)})`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h * 0.6, range(rnd, 0.5, 1.3), 0, 7);
      g.fill();
    }
    const mx = w * 0.4;
    const my = h * 0.36;
    const halo = g.createRadialGradient(mx, my, 10, mx, my, 110);
    halo.addColorStop(0, "rgba(225,232,255,0.45)");
    halo.addColorStop(1, "rgba(225,232,255,0)");
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);
    g.filter = "blur(1px)";
    g.fillStyle = "#fbf7ea";
    g.beginPath();
    g.arc(mx, my, 19, 0, 7);
    g.fill();
    g.filter = "blur(7px)";
    ["#2b3957", "#202c45", "#161f33"].forEach((col, l) => {
      g.fillStyle = col;
      for (let i = 0; i < 26; i++) {
        g.beginPath();
        g.arc(rnd() * w, h * (0.76 + l * 0.09) + range(rnd, -10, 14), range(rnd, 24, 52), 0, 7);
        g.fill();
      }
      g.fillRect(0, h * (0.8 + l * 0.09), w, h);
    });
    g.filter = "blur(2.5px)";
    g.fillStyle = "#ffc97c";
    for (let i = 0; i < 9; i++) g.fillRect(rnd() * w, h * range(rnd, 0.74, 0.9), 5, 6);
    g.filter = "none";
  });
}

/** Rice-paper lantern: white with thin horizontal wire ribs. */
export function paperLanternTexture() {
  return canvasTexture("lantern", 256, 512, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 20) {
      g.fillStyle = "#dedad2";
      g.fillRect(0, y, w, 2.5);
      g.fillStyle = "#f1eee8";
      g.fillRect(0, y + 2.5, w, 6);
    }
    grain(g, w, h, 5, 0.03);
  });
}

/** Pegboard: warm white board with a regular hole grid. */
export function pegboardTexture() {
  return canvasTexture(
    "pegboard",
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#fdfdfb";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#c9c5bd";
      const step = w / 16;
      for (let y = step / 2; y < h; y += step)
        for (let x = step / 2; x < w; x += step) {
          g.beginPath();
          g.arc(x, y, 3.2, 0, 7);
          g.fill();
        }
    },
    { repeat: true }
  );
}

/** Grayscale spine detail (bands + title block) multiplied by per-book colour. */
export function bookSpineTexture() {
  return canvasTexture("spine", 64, 256, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(0, 18, w, 5);
    g.fillRect(0, h - 26, w, 5);
    g.fillStyle = "rgba(255,240,200,0.9)";
    g.fillRect(w * 0.2, h * 0.3, w * 0.6, h * 0.28);
    g.fillStyle = "rgba(0,0,0,0.35)";
    for (let i = 0; i < 6; i++) g.fillRect(w * 0.28, h * 0.33 + i * 10, w * 0.44, 3);
    const rnd = mulberry32(3);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(0,0,0,${rnd() * 0.06})`;
      g.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
  });
}

/** Subtle procedural noise used as a bump map for paint / plastic. */
export function noiseTexture(key = "noise", size = 256, contrast = 40) {
  return canvasTexture(
    key,
    size,
    size,
    (g, w, h) => {
      const img = g.createImageData(w, h);
      const rnd = mulberry32(99);
      for (let i = 0; i < w * h; i++) {
        const v = 128 + (rnd() - 0.5) * contrast;
        img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    },
    { repeat: true }
  );
}
