/** Small text layout kit for the screens, notes and frames drawn on a 2D canvas. */

export const SANS = `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
export const SERIF = `Georgia, "Times New Roman", serif`;

export type TextStyle = { size: number; color: string; weight?: number; family?: string; line?: number; align?: "left" | "center" };

type Word = { text: string; todo: boolean };

const setFont = (g: CanvasRenderingContext2D, s: TextStyle) => {
  g.font = `${s.weight ?? 400} ${s.size}px ${s.family ?? SANS}`;
};

/** Splits into words and remembers which ones sit inside [square brackets]. */
function words(text: string): Word[] {
  return text
    .split(/(\[[^\]]+\])/)
    .flatMap((part) => part.split(/\s+/).filter(Boolean).map((t) => ({ text: t, todo: part.startsWith("[") })));
}

function layout(g: CanvasRenderingContext2D, text: string, maxW: number, s: TextStyle) {
  setFont(g, s);
  const space = g.measureText(" ").width;
  const lines: { words: (Word & { x: number; w: number })[]; w: number }[] = [];
  let line: (Word & { x: number; w: number })[] = [];
  let x = 0;
  for (const word of words(text)) {
    const w = g.measureText(word.text).width;
    if (line.length && x + w > maxW) {
      lines.push({ words: line, w: x - space });
      line = [];
      x = 0;
    }
    line.push({ ...word, x, w });
    x += w + space;
  }
  if (line.length) lines.push({ words: line, w: x - space });
  return lines;
}

export const textWidth = (g: CanvasRenderingContext2D, text: string, s: TextStyle) => {
  setFont(g, s);
  return g.measureText(text).width;
};

/** Lays text out; if it is taller than maxH, or a word is wider than maxW, the type gets smaller until it fits. */
function fit(g: CanvasRenderingContext2D, text: string, maxW: number, style: TextStyle, maxH: number) {
  const s = { ...style };
  let lines = layout(g, text, maxW, s);
  const tooBig = () => lines.length * s.size * (s.line ?? 1.35) > maxH || lines.some((l) => l.w > maxW + 1);
  while (tooBig() && s.size > style.size * 0.5) {
    s.size -= Math.max(0.5, style.size * 0.04);
    lines = layout(g, text, maxW, s);
  }
  return { s, lines };
}

export function textHeight(g: CanvasRenderingContext2D, text: string, maxW: number, style: TextStyle, maxH = Infinity) {
  const { s, lines } = fit(g, text, maxW, style, maxH);
  return lines.length * s.size * (s.line ?? 1.35);
}

/** Draws wrapped text from its top edge and returns the y below it. */
export function drawText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, style: TextStyle, maxH = Infinity): number {
  if (!text) return y;
  const { s, lines } = fit(g, text, maxW, style, maxH);
  const lh = s.size * (s.line ?? 1.35);
  g.textBaseline = "middle";
  g.textAlign = "left";
  lines.forEach((l, i) => {
    const x0 = s.align === "center" ? x + (maxW - l.w) / 2 : x;
    const cy = y + lh * (i + 0.5);
    // marker behind everything that is still to be filled in
    for (let a = 0; a < l.words.length; a++) {
      if (!l.words[a].todo) continue;
      let b = a;
      while (b + 1 < l.words.length && l.words[b + 1].todo) b++;
      g.fillStyle = "#ffe27a";
      g.fillRect(x0 + l.words[a].x - s.size * 0.12, cy - s.size * 0.62, l.words[b].x + l.words[b].w - l.words[a].x + s.size * 0.24, s.size * 1.24);
      a = b;
    }
    for (const w of l.words) {
      g.fillStyle = w.todo ? "#3d2d00" : s.color;
      g.fillText(w.text, x0 + w.x, cy);
    }
  });
  return y + lines.length * lh;
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, lineWidth = 1) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lineWidth;
    g.stroke();
  }
}

/** Fills a box with an image, cropped like CSS object-fit: cover. */
export function drawCover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / k;
  const sh = h / k;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}
