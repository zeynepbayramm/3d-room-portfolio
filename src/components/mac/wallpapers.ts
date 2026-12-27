/** Desktop pictures painted in code: a soft sky with folds of silk across it. */

type Paper = { id: string; name: string; sky: [string, string, string]; silk: [string, string][] };

export const WALLPAPERS: Paper[] = [
  { id: "dawn", name: "Dawn", sky: ["#8fb6dd", "#e7c3d3", "#f9ddd0"], silk: [["#f3a9b7", "#fbe0dc"], ["#b8a9dc", "#f3c6d4"], ["#7fa6d6", "#cfe0f2"], ["#f7c5b0", "#fff0e4"]] },
  { id: "peony", name: "Peony", sky: ["#e58fa6", "#f3bcc6", "#fbe6e2"], silk: [["#cf6d8c", "#f4b7c4"], ["#f6cfd2", "#fff4f1"], ["#dd8aa3", "#fad9dc"], ["#f2b3a7", "#fde7dc"]] },
  { id: "sky", name: "Sky", sky: ["#4f8fc9", "#8fc0e4", "#dcedf6"], silk: [["#2f72b4", "#86b9e2"], ["#a5d2ea", "#f1f9fc"], ["#5c9ed4", "#bfdff1"], ["#8fc7d8", "#e4f5f3"]] },
  { id: "night", name: "Night", sky: ["#171a35", "#38335f", "#7a5a83"], silk: [["#24295a", "#5b5a9c"], ["#6a4c86", "#c98aa6"], ["#1c2147", "#454a88"], ["#8a5f8f", "#e9b1b0"]] },
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const done = new Map<string, HTMLCanvasElement>();

export function wallpaper(id: string) {
  const paper = WALLPAPERS.find((p) => p.id === id) ?? WALLPAPERS[0];
  const old = done.get(paper.id);
  if (old) return old;
  const W = 1600;
  const H = 1000;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, W * 0.35, H);
  paper.sky.forEach((c, i) => sky.addColorStop(i / 2, c));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  // each fold is a wide band between two waves, bright along its upper edge and gone at the lower one
  paper.silk.forEach(([deep, light], n) => {
    const wave = (t: number, k: number) => H * (0.3 + n * 0.17) + Math.sin(t * 3.1 + n * 1.9 + k * 0.5) * H * (0.17 - n * 0.02) + (t - 0.5) * H * (n % 2 ? -0.42 : 0.36) + k * H * 0.34;
    const edge = (k: number) => {
      g.beginPath();
      for (let i = 0; i <= 80; i++) g.lineTo((i / 80) * W, wave(i / 80, k));
    };
    // column by column, so the shading is smooth
    const [d, l] = [deep, light].map(rgb);
    for (let x = 0; x < W; x++) {
      const t = x / W;
      const top = wave(t, 0);
      const shine = 0.5 + 0.5 * Math.sin(t * 4.2 + n * 2.2);
      const at = (k: number, alpha: number) => `rgba(${d.map((v, i) => Math.round(v + (l[i] - v) * k)).join(",")},${alpha})`;
      const fold = g.createLinearGradient(0, top, 0, wave(t, 1));
      fold.addColorStop(0, at(1, 0.95));
      fold.addColorStop(0.16, at(0.35 + 0.5 * shine, 0.85));
      fold.addColorStop(0.5, at(0.6 * shine, 0.4));
      fold.addColorStop(1, at(0.3, 0));
      g.fillStyle = fold;
      g.fillRect(x, top, 1, wave(t, 1) - top);
    }
    g.globalAlpha = 0.5;
    g.lineWidth = 2.5;
    g.strokeStyle = light;
    edge(0);
    g.stroke();
    g.globalAlpha = 1;
  });
  done.set(paper.id, canvas);
  return canvas;
}
