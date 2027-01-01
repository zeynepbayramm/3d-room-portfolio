/**
 * Draws the peony and the word "loading" of the opening screen with one pen, and writes them to
 * src/components/peony/ink.ts as plain shapes.
 *
 *   node scripts/draw-peony.mjs
 */
import { writeFileSync } from "node:fs";

const NIB = 1.4;
const r1 = (n) => +n.toFixed(1);
const rad = (d) => (d * Math.PI) / 180;

/* ------------------------------------------------------------------ ink */

let seed = 7;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
/** smooth random curve between 0 and 1 */
const noise = () => {
  const v = Array.from({ length: 97 }, random);
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const k = f * f * (3 - 2 * f);
    return v[i % 97] * (1 - k) + v[(i + 1) % 97] * k;
  };
};

/** smooth line through the points, one sample about every 1.5 units */
function curve(points, closed = false) {
  const n = points.length;
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const steps = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

/** A pen line whose pressure changes: thick, thin, and now and then lifted off the paper. */
function pen(points, { closed = false, width = 2.5, lift = 0.2, coarse = 3 } = {}) {
  const line = curve(points, closed);
  if (closed) line.push(line[0]);
  const press = noise();
  const wob = noise();
  const start = random() * 40;
  const strokes = [];
  let run = [];
  let s = 0;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    s += Math.hypot(p[0] - a[0], p[1] - a[1]);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const normal = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    const pressure = press(start + s / 15) - lift;
    const ends = closed ? 1 : Math.min(1, 0.25 + Math.min(i, line.length - 1 - i) / 6);
    if (pressure <= 0) {
      if (run.length > 2) strokes.push(run);
      run = [];
      return;
    }
    const half = (width * NIB * ends * (0.28 + 0.85 * pressure)) / 2;
    const off = (wob(s / 11) - 0.5) * 1.3;
    run.push({ p: [p[0] + normal[0] * off, p[1] + normal[1] * off], normal, half });
  });
  if (run.length > 2) strokes.push(run);
  return strokes
    .map((stroke) => {
      const keep = stroke.filter((_, i) => i % coarse === 0 || i === stroke.length - 1);
      const side = (k) => keep.map(({ p, normal, half }, i) => {
        const h = i === 0 || i === keep.length - 1 ? 0.15 : half;
        return [r1(p[0] + normal[0] * h * k), r1(p[1] + normal[1] * h * k)];
      });
      return shape([...side(1), ...side(-1).reverse()]);
    })
    .join("");
}

function shape(pts) {
  let [x, y] = pts[0];
  let d = `M${x} ${y}l`;
  pts.slice(1).forEach(([a, b]) => {
    const dx = r1(a - x);
    const dy = r1(b - y);
    d += `${dx} ${dy} `;
    x = r1(x + dx);
    y = r1(y + dy);
  });
  return `${d.trim().replace(/ -/g, "-")}z`.replace(/(^|[\s-])0\./g, "$1.");
}

/* --------------------------------------------------------------- the peony */

const at = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
/** one petal from the middle outwards: `r` long, `w` wide (radians), with a soft, uneven, notched edge */
const petal = (a, r, w) => {
  const u = () => 1 + (random() - 0.5) * 0.07;
  return [at(a - w * 0.35, r * 0.2), at(a - w * 0.62, r * 0.55 * u()), at(a - w * 0.56, r * 0.85 * u()), at(a - w * 0.3, r * 1.0 * u()), at(a - w * 0.1, r * 1.01 * u()), at(a + w * 0.02, r * 0.93), at(a + w * 0.16, r * 1.02 * u()), at(a + w * 0.36, r * 0.98 * u()), at(a + w * 0.58, r * 0.83 * u()), at(a + w * 0.62, r * 0.52 * u()), at(a + w * 0.35, r * 0.2)];
};
/** petals lie over one another all the way round */
const round = (n, r, turn, spread, veins) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * 2 * Math.PI + (random() - 0.5) * 0.12;
    const long = r * (0.95 + random() * 0.1);
    const p = petal(a, long, ((2 * Math.PI) / n) * spread);
    return {
      shape: shape(curve(p, true).filter((_, k) => k % 3 === 0)),
      line: pen(p, { width: 1.5, lift: 0.1 }) + Array.from({ length: veins }, (_, k) => { const b = a + (k - (veins - 1) / 2) * 0.13; return pen([at(b, long * 0.62), at(b + 0.02, long * 0.72), at(b, long * (0.8 + random() * 0.06))], { width: 0.9, lift: 0.05 }); }).join(""),
    };
  });
const leaf = (a, r, w) => {
  const p = [at(a, 60), at(a - w * 0.7, r * 0.72), at(a - w * 0.35, r * 0.9), at(a, r), at(a + w * 0.4, r * 0.88), at(a + w * 0.7, r * 0.7)];
  return { shape: shape(curve(p, true).filter((_, k) => k % 3 === 0)), line: pen(p, { width: 1.5, closed: true }) + pen([at(a, 70), at(a + 0.02, r * 0.8), at(a, r * 0.95)], { width: 1.1 }) };
};
/** from the back to the front */
const rounds = [
  [leaf(0.62, 146, 0.34), leaf(2.5, 150, 0.32), leaf(-1.2, 143, 0.3)],
  round(8, 118, 0, 1.12, 3),
  round(8, 96, 0.5, 1.12, 2),
  round(7, 74, 0.2, 1.15, 2),
  round(6, 52, 0.6, 1.2, 1),
  round(5, 32, 0.1, 1.3, 0),
];
/** yellow threads in the middle */
const heart = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * Math.PI + random() * 0.3; const r = 6 + random() * 6; return { stem: pen([at(a, 1), at(a, r * 0.6), at(a, r)], { width: 1, lift: -0.2 }), dot: shape(Array.from({ length: 6 }, (_, k) => { const [x, y] = at(a, r + 1); const [dx, dy] = at((k / 6) * 2 * Math.PI, 1.9); return [x + dx, y + dy]; })) }; });

/* ---------------------------------------------------------------- the word */

const bowl = [[20, -23], [12, -27], [3, -20], [1, -9], [8, 0], [16, -5], [20, -17]];
const letters = {
  a: [[bowl, [[21, -27], [20, -13], [21, -3], [27, -2]]], 32],
  d: [[bowl, [[23, -53], [21, -27], [21, -4], [27, -2]]], 32],
  g: [[bowl, [[21, -27], [21, -5], [19, 11], [10, 17], [1, 12]]], 33],
  i: [[[[3, -26], [2, -11], [4, -1], [10, -2]]], 15, [5, -39]],
  l: [[[[1, -51], [0, -25], [1, -5], [6, 0], [11, -4]]], 16],
  n: [[[[2, -26], [3, -13], [2, 0]], [[3, -13], [9, -25], [17, -25], [19, -12], [19, -3], [25, -2]]], 30],
  o: [[[[13, -27], [4, -22], [1, -11], [8, 0], [17, -3], [21, -15], [15, -26], [9, -26]]], 28],
  ".": [[], 11, [4, -2]],
};
const slant = ([x, y]) => [x - y * 0.14, y];
const move = (dx) => ([x, y]) => [x + dx, y];
let penX = 0;
const word = [..."loading..."]
  .map((sign) => {
    const [strokes, step, dot] = letters[sign];
    const to = move(penX);
    penX += step;
    const round = dot && Array.from({ length: 7 }, (_, k) => { const [x, y] = slant(dot); return to([x + 2.7 * Math.cos((k / 7) * 2 * Math.PI), y + 2.9 * Math.sin((k / 7) * 2 * Math.PI)]); });
    return strokes.map((st) => pen(st.map(slant).map(to), { width: 2.7, lift: -0.12 })).join("") + (round ? shape(round) : "");
  })
  .join("");

writeFileSync(
  "src/components/peony/ink.ts",
  `/** Written by scripts/draw-peony.mjs: change the drawing there. */
/** rounds of petals from the back to the front; the first are the leaves */
export const ROUNDS: { shape: string; line: string }[][] = ${JSON.stringify(rounds, null, 1)};
export const HEART = ${JSON.stringify({ stems: heart.map((h) => h.stem).join(""), dots: heart.map((h) => h.dot).join("") }, null, 1)};
export const WORD = ${JSON.stringify({ width: penX + 10, line: word }, null, 1)};
`,
);
console.log("rounds", JSON.stringify(rounds).length, "word", word.length);
