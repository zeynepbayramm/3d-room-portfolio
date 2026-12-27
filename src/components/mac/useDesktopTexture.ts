import { useEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { portfolio } from "@/content/portfolio";
import { drawText, roundRect } from "@/lib/canvasText";
import { useRoomFocus } from "@/lib/roomFocus";
import { APPS, appIcon, folderIcon } from "./icons";
import { clockText, folderSpot, foldersShown, notch } from "./metrics";
import { useDesktop } from "./store";
import { wallpaper } from "./wallpapers";

const W = 1600;
const H = 1000;

const load = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = fail;
    i.src = src;
  });

/** The minute, while someone sits at the computer. */
export function useNow(active: boolean) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    let t = 0;
    const tick = () => {
      setNow(new Date());
      t = window.setTimeout(tick, 60_100 - (Date.now() % 60_000));
    };
    tick();
    return () => clearTimeout(t);
  }, [active]);
  return now;
}

/**
 * The laptop's desktop as seen from the room, and during the way there. Drawn again only
 * when something on it changes: another wallpaper or window size, or the minute while the visitor sits there.
 */
export function useDesktopTexture() {
  const { wallpaper: paper, dark, metrics: m } = useDesktop();
  const { place, arrived } = useRoomFocus();
  // not during the way there: a new picture of this size would make the camera stumble
  const now = useNow(place === "monitor" && arrived);
  const time = clockText(now, m.compact);
  const invalidate = useThree((s) => s.invalidate);

  const { canvas, map } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return { canvas, map };
  }, []);
  useEffect(() => () => map.dispose(), [map]);

  const day = now.toDateString();
  const [icons, setIcons] = useState<{ apps: HTMLImageElement[]; folders: HTMLImageElement[] }>();
  useEffect(() => {
    let alive = true;
    const today = new Date(day);
    Promise.all([Promise.all(APPS.map((a) => load(appIcon(a.id, today)))), Promise.all(portfolio.projects.items.map((_, i) => load(folderIcon(i))))]).then(
      ([apps, folders]) => alive && setIcons({ apps, folders }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [day]);

  useMemo(() => {
    const g = canvas.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(wallpaper(paper), 0, 0, W, H);
    g.scale(W / m.w, W / m.w);

    // menu bar
    const ink = dark ? "#f4f2f4" : "#2a282c";
    g.fillStyle = dark ? "rgba(30,28,36,0.62)" : "rgba(255,255,255,0.62)";
    g.fillRect(0, 0, m.w, m.bar);
    const line = (m.bar - m.text * 1.35) / 2;
    drawText(g, "✿", 12, line, 40, { size: m.text + 3, color: ink });
    drawText(g, "Zeynep", 38, line, 200, { size: m.text, weight: 700, color: ink });
    g.font = `500 ${m.text}px system-ui, sans-serif`;
    g.textBaseline = "middle";
    g.textAlign = "right";
    g.fillStyle = ink;
    g.fillText(time, m.w - 14, m.bar / 2);
    g.textAlign = "left";
    const n = notch(m);
    g.fillStyle = "#060607";
    g.beginPath();
    g.roundRect((m.w - n.w) / 2, -10, n.w, n.h + 10, 7);
    g.fill();

    // folders
    const { items } = portfolio.projects;
    for (let i = 0; i < foldersShown(m, items.length); i++) {
      const { x, y } = folderSpot(m, i);
      const { cell, size, text } = m.folder;
      if (icons) g.drawImage(icons.folders[i], x + (cell - size) / 2, y, size, size);
      g.shadowColor = "rgba(20,20,40,0.55)";
      g.shadowBlur = 4;
      drawText(g, items[i].name, x + 4, y + size + 2, cell - 8, { size: text, weight: 600, color: "#ffffff", align: "center", line: 1.25 }, text * 2.6);
      g.shadowColor = "transparent";
    }

    // dock
    const dw = APPS.length * m.icon + (APPS.length - 1) * m.gap + m.pad * 2;
    const dh = m.icon + m.pad * 2;
    const dx = (m.w - dw) / 2;
    const dy = m.h - m.bottom - dh;
    roundRect(g, dx, dy, dw, dh, m.icon * 0.4, dark ? "rgba(40,38,48,0.5)" : "rgba(255,255,255,0.42)", "rgba(255,255,255,0.45)");
    icons?.apps.forEach((img, i) => g.drawImage(img, dx + m.pad + i * (m.icon + m.gap), dy + m.pad, m.icon, m.icon));
    map.needsUpdate = true;
  }, [canvas, map, paper, dark, m, time, icons]);
  useEffect(() => invalidate(), [paper, dark, m, time, icons, invalidate]);
  return map;
}
