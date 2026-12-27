/**
 * Draws the teddy of the opening screen and works out its story, then writes
 *   src/components/openingTeddy/ink.ts            the drawing: broken ink lines as plain shapes
 *   src/components/openingTeddy/story.module.css  the movement: one keyframe track per part
 * Both are made ahead of time so that the page needs no script to show them.
 *
 *   node scripts/draw-opening-teddy.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";

const W = 360;
const H = 460;
const GROUND = 430;
/** the figure is shown small, so the pen is broad */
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
function pen(points, { closed = false, width = 2.5, lift = 0.2 } = {}) {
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
      const keep = stroke.filter((_, i) => i % 3 === 0 || i === stroke.length - 1);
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
const fill = (points) => shape(curve(points, true).filter((_, i) => i % 3 === 0));
const ring = (cx, cy, rx, ry, n = 10, tilt = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    const [x, y] = [rx * Math.cos(a), ry * Math.sin(a)];
    return [cx + x * Math.cos(rad(tilt)) - y * Math.sin(rad(tilt)), cy + x * Math.sin(rad(tilt)) + y * Math.cos(rad(tilt))];
  });
/** short hairs */
const fur = (list) => list.map(([x, y, a, l = 7]) => pen([[x, y], [x + (l / 2) * Math.cos(rad(a)) + 1, y + (l / 2) * Math.sin(rad(a))], [x + l * Math.cos(rad(a + 14)), y + l * Math.sin(rad(a + 14))]], { width: 1.6, lift: -0.2 })).join("");
const thin = { width: 1.9, lift: 0.08 };

/* -------------------------------------------------------------- drawing */

const NECK = [154, 278];
const HIP = [150, 362];
const FAR_HIP = [168, 362];
const SHOULDER = [164, 317];
const FAR_SHOULDER = [174, 308];
const ARM = 74;

const headLine = [[126, 272], [111, 246], [113, 214], [134, 192], [164, 187], [189, 199], [201, 219], [210, 227], [219, 237], [219, 252], [208, 265], [188, 276], [156, 282]];
const bodyLine = [[136, 280], [119, 308], [110, 342], [120, 372], [148, 387], [180, 382], [199, 356], [198, 320], [184, 288], [160, 276]];
const leg = (x) => [[-21, -14], [-24, 14], [-21, 40], [-17, 60], [-4, 68], [16, 68], [33, 66], [37, 55], [29, 46], [17, 41], [17, 16], [20, -10]].map(([a, b]) => [x + a, HIP[1] + b]);
const arm = ([x, y]) => [[-9, -9], [12, -14], [38, -13], [62, -13], [78, -10], [84, 1], [77, 12], [60, 13], [38, 13], [12, 15], [-9, 12]].map(([a, b]) => [x + a, y + b]);

/** the ruffle: a wavy edge hanging from the neck, with folds */
const FOLDS = 9;
const waves = Array.from({ length: FOLDS * 4 + 1 }, (_, i) => {
  const a = rad(200 - (220 * i) / (FOLDS * 4) + [0, 5, 0, -5][i % 4]);
  const out = [0.8, 0.97, 1.06, 0.97][i % 4];
  return [156 + 55 * out * Math.cos(a), 275 + 36 * out * Math.sin(a)];
});
const collarTop = [[199, 270], [180, 279], [156, 283], [132, 279], [113, 268]];

const ink = {
  farEar: { paper: fill(ring(177, 190, 15, 16)), line: pen(ring(177, 190, 15, 16), { closed: true }) },
  head: {
    paper: fill(headLine),
    line:
      pen(headLine, { width: 2.8 }) +
      pen([[214, 248], [212, 256], [204, 260], [196, 256]], { width: 2.4, lift: -0.2 }) +
      fur([[118, 232, 150], [116, 244, 130], [121, 258, 120], [150, 193, -40], [160, 197, -30], [172, 256, 60, 6], [165, 262, 60, 6]]),
  },
  nose: { solid: fill([[208, 229], [216, 227], [223, 233], [221, 242], [213, 241]]) },
  ear: {
    paper: fill(ring(139, 200, 18, 19, 10, -12)),
    line: pen(ring(139, 200, 18, 19, 10, -12).slice(3).concat(ring(139, 200, 18, 19, 10, -12).slice(0, 2)), { width: 2.7 }) + pen([[131, 206], [131, 195], [140, 190], [147, 197]], thin),
  },
  eyeOpen: { solid: fill(ring(190, 227, 4, 5.4, 8, 10)), line: pen([[183, 217], [189, 214], [195, 216]], thin) },
  eyeHappy: { line: pen([[182, 230], [186, 223], [191, 222], [196, 229]], { width: 3.4, lift: -0.35 }) },
  body: {
    paper: fill(bodyLine),
    line: pen(bodyLine.slice(0, 9), { width: 2.8 }) + fur([[176, 338, 60], [184, 346, 70], [172, 350, 60], [122, 330, 110], [120, 342, 100]]),
  },
  tail: { paper: fill(ring(108, 358, 10, 9)), line: pen(ring(108, 358, 10, 9), { closed: true }) },
  collar: {
    paper: fill([...waves, ...collarTop]),
    line:
      pen(waves, { width: 2.6, lift: 0.1 }) +
      pen(collarTop, { width: 2 }) +
      waves.map(([x, y], i) => (i % 4 === 0 && i && i < FOLDS * 4 ? pen([[156 + (x - 156) * 0.8, 279 + (y - 279) * 0.35], [156 + (x - 156) * 0.9, 279 + (y - 279) * 0.7], [x, y]], { ...thin, width: 1.8 }) : "")).join(""),
  },
  leg: { paper: fill(leg(HIP[0])), line: pen(leg(HIP[0]).slice(1, 11), { width: 2.8 }) + pen([[177, 428], [174, 421], [177, 415]], thin) + pen([[169, 429], [166, 422], [168, 417]], thin) },
  farLeg: { paper: fill(leg(FAR_HIP[0])), line: pen(leg(FAR_HIP[0]).slice(1, 11), { width: 2.5, lift: 0.16 }) },
  arm: {
    paper: fill(arm(SHOULDER)),
    line: pen(arm(SHOULDER).slice(1, 10), { width: 2.8 }) + [-6, 0, 6].map((d) => pen([[SHOULDER[0] + 81, SHOULDER[1] + d], [SHOULDER[0] + 74, SHOULDER[1] + d - 1.5], [SHOULDER[0] + 69, SHOULDER[1] + d]], thin)).join(""),
  },
  farArm: { paper: fill(arm(FAR_SHOULDER)), line: pen(arm(FAR_SHOULDER).slice(1, 10), { width: 2.5, lift: 0.16 }) },
  balloon: {
    wash: fill(ring(249, 178, 32, 37, 10)),
    line:
      pen(ring(246, 180, 34, 39, 12, 6), { closed: true, width: 3 }) +
      pen([[241, 219], [237, 227], [245, 229], [250, 226], [246, 219]], thin) +
      pen([[226, 168], [229, 158], [237, 151]], { ...thin, lift: 0 }) +
      pen([[244, 229], [248, 246], [241, 264], [240, 282], [236, 300], [241, 312], [235, 326]], { width: 2, lift: 0.02 }),
  },
  joy: { line: [[122, 170, -112], [100, 186, -144], [148, 162, -86]].map(([x, y, a]) => pen([[x, y], [x + 6 * Math.cos(rad(a)), y + 6 * Math.sin(rad(a))], [x + 13 * Math.cos(rad(a)), y + 13 * Math.sin(rad(a))]], { width: 2.8, lift: -0.3 })).join("") },
};
/** the balloon's string passes through the paw here */
const GRIP = [239, 290];
/** the ground repeats every STRIDE units */
const STRIDE = 240;
const tile = [[6, 34, 0], [58, 14, 5], [92, 40, 1], [150, 10, 6], [178, 46, 0]];
const groundLine = [];
for (let k = 0; k < 3; k++) {
  const keep = seed;
  seed = 99;
  for (const [x, l, y] of tile) groundLine.push(pen([[x + k * STRIDE, GROUND + 3 + y], [x + l / 2 + k * STRIDE, GROUND + 4 + y], [x + l + k * STRIDE, GROUND + 3 + y]], { width: 2, lift: 0 }));
  for (const [x, y] of [[140, GROUND + 2]]) for (const [dx, dy] of [[-5, -8], [0, -11], [5, -7]]) groundLine.push(pen([[x + k * STRIDE, y], [x + dx * 0.4 + k * STRIDE, y + dy * 0.6], [x + dx + k * STRIDE, y + dy]], { width: 1.8, lift: -0.2 }));
  seed = keep;
}
ink.ground = { line: groundLine.join("") };

/** "loading" is written with the same pen: each letter as strokes standing on the line y = 0, then the step to the next */
const bowl = [[20, -23], [12, -27], [3, -20], [1, -9], [8, 0], [16, -5], [20, -17]];
const letters = [
  [[[[1, -51], [0, -25], [1, -5], [6, 0], [11, -4]]], 16],
  [[[[13, -27], [4, -22], [1, -11], [8, 0], [17, -3], [21, -15], [15, -26], [9, -26]]], 28],
  [[bowl, [[21, -27], [20, -13], [21, -3], [27, -2]]], 32],
  [[bowl, [[23, -53], [21, -27], [21, -4], [27, -2]]], 32],
  [[[[3, -26], [2, -11], [4, -1], [10, -2]]], 15, [5, -39]],
  [[[[2, -26], [3, -13], [2, 0]], [[3, -13], [9, -25], [17, -25], [19, -12], [19, -3], [25, -2]]], 30],
  [[bowl, [[21, -27], [21, -5], [19, 11], [10, 17], [1, 12]]], 33],
];
const BASE = GROUND + 72;
const SIZE = 0.88;
const wordWidth = letters.reduce((w, l) => w + l[1], 0) + 30; // the dots take 30
let penX = W / 2 - (wordWidth * SIZE) / 2;
const write = ([x, y]) => [penX + (x - y * 0.14) * SIZE, BASE + y * SIZE];
ink.word = {
  line: letters
    .map(([strokes, next, dot]) => {
      const d = strokes.map((st) => pen(st.map(write), { width: 2.7, lift: -0.12 })).join("") + (dot ? fill(ring(...write(dot), 2.6, 2.9, 7)) : "");
      penX += next * SIZE;
      return d;
    })
    .join(""),
};
[1, 2, 3].forEach((n) => {
  ink[`dot${n}`] = { solid: fill(ring(...write([n * 11 - 6, -2]), 2.7, 2.9, 7)) };
});

/* ---------------------------------------------------------------- story */

const T = 6.4;
const smooth = (a, b, t) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a, b, k) => a + (b - a) * k;
/** follows the listed [time, value] pairs with soft starts and stops */
const track = (keys) => (t) => {
  let i = keys.findIndex(([k]) => k > t);
  if (i < 0) return keys.at(-1)[1];
  if (i === 0) return keys[0][1];
  return mix(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], t));
};

/**
 * The teddy never stops walking and the ground never stops passing by; everything else happens in
 * step with that walk. So the round has no beginning or end, and may be cut off at any moment.
 */
const STEP = 0.8;
const step = (t) => Math.sin((2 * Math.PI * t) / STEP);
const LOST = 1.5; // the string slips out of the paw
const CAUGHT = 3.4; // top of the second leap
/** leaps: middle, half length, height. The middles fall where the legs are widest apart. */
const leaps = [[2.6, 0.3, 26], [CAUGHT, 0.34, 54], [4.2, 0.27, 20], [5, 0.25, 13]];
const lift = (t) => leaps.reduce((h, [m, half, top]) => h + (Math.abs(t - m) < half ? top * (1 - ((t - m) / half) ** 2) : 0), 0);
const airborne = (t) => smooth(0, 16, lift(t));
/** bends the knees between leaps, stretches in the air */
const squash = track([[2.0, 0], [2.25, 0.07], [2.4, -0.03], [2.6, 0], [2.98, 0.09], [3.15, -0.05], [3.4, 0], [3.82, 0.07], [4.0, -0.02], [4.2, 0], [4.6, 0.05], [4.8, -0.01], [5, 0], [5.35, 0.03], [5.7, 0]]);

const bear = (t) => ({ at: [150, GROUND], move: [0, -lift(t) - (1 - airborne(t)) * 3 * step(t) ** 2], turn: (1 - airborne(t)) * 1.6 * step(t) + track([[1.5, 0], [2.2, 3], [3.4, -3], [4.2, -2], [5, 0]])(t), scale: [1 + squash(t) * 0.6, 1 - squash(t)] });
const armTurn = (t) => track([[1.4, -13], [1.9, -34], [2.25, -20], [2.6, -52], [2.98, -20], [3.32, -46], [3.5, -46], [3.86, -17], [4.2, -30], [4.6, -14], [5, -24], [5.5, -13]])(t) + (1 - airborne(t)) * 3 * step(t + 0.1);
const armReach = (t) => track([[2.2, 1], [2.6, 1.1], [2.98, 1], [3.32, 1.1], [3.8, 1]])(t);

const place = (p, { at, move = [0, 0], turn = 0, scale = [1, 1] }) => {
  const [x, y] = [(p[0] - at[0]) * scale[0], (p[1] - at[1]) * scale[1]];
  const [c, s] = [Math.cos(rad(turn)), Math.sin(rad(turn))];
  return [at[0] + move[0] + x * c - y * s, at[1] + move[1] + x * s + y * c];
};
const armPart = (t) => ({ at: SHOULDER, turn: armTurn(t), scale: [armReach(t), 1] });
const paw = (t) => place(place([SHOULDER[0] + ARM, SHOULDER[1]], armPart(t)), bear(t));
/** loose, the balloon rises, dodges the first jump and waits where the second one reaches it */
const slip = paw(LOST);
const catchAt = paw(CAUGHT);
const loose = (t) => [
  track([[LOST, slip[0]], [2.2, slip[0] + 10], [2.8, catchAt[0] + 10], [CAUGHT, catchAt[0]]])(t),
  track([[LOST, slip[1]], [2.45, catchAt[1] - 26], [2.85, catchAt[1] - 26], [CAUGHT, catchAt[1]]])(t),
];

const parts = {
  bear,
  head: (t) => ({ at: NECK, turn: track([[1.4, 0], [1.9, -18], [2.3, -14], [2.6, -23], [3.0, -15], [3.35, -22], [3.8, 3], [4.2, -8], [4.6, 4], [5, -5], [5.6, 0]])(t) + (1 - airborne(t)) * 2 * step(t - 0.1) }),
  arm: armPart,
  farArm: (t) => ({ at: FAR_SHOULDER, turn: mix(track([[1.6, 124], [2.1, 70], [5.1, 70], [5.7, 124]])(t) - 26 * step(t), -40, airborne(t)) }),
  leg: (t) => ({ at: HIP, turn: 25 * mix(step(t), 1, airborne(t)) }),
  farLeg: (t) => ({ at: FAR_HIP, turn: -25 * mix(step(t), 1, airborne(t)) }),
  balloon: (t) => {
    const free = t > LOST && t < CAUGHT;
    const p = free ? loose(t) : paw(t);
    return { at: GRIP, move: [p[0] - GRIP[0], p[1] - GRIP[1]], turn: 9 + 3 * Math.sin((2 * Math.PI * t) / (2 * STEP)) + track([[3.4, 0], [3.8, 5], [4.2, -3], [4.6, 3], [5.1, 0]])(t) };
  },
  joy: (t) => ({ at: [140, 200], turn: 0, scale: Array(2).fill(track([[3.4, 0.5], [3.6, 1], [4.8, 1.08]])(t)), fade: track([[3.4, 0], [3.55, 1], [4.4, 1], [4.8, 0]])(t) }),
};

/* ------------------------------------------------------------------ css */

/** keeps only the moments needed to stay within a fraction of a unit of the true movement */
function thinOut(rows, tolerance) {
  const keep = new Set([0, rows.length - 1]);
  const split = (a, b) => {
    let worst = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const k = (i - a) / (b - a);
      rows[i].forEach((v, j) => {
        const e = Math.abs(v - mix(rows[a][j], rows[b][j], k)) / tolerance[j];
        if (e > worst) [worst, at] = [e, i];
      });
    }
    if (worst > 1) {
      keep.add(at);
      split(a, at);
      split(at, b);
    }
  };
  split(0, rows.length - 1);
  return [...keep].sort((a, b) => a - b);
}

let css = "/* Written by scripts/draw-opening-teddy.mjs: change the story there. */\n";
const N = 300;
for (const [name, at] of Object.entries(parts)) {
  const rows = Array.from({ length: N + 1 }, (_, i) => {
    const { move = [0, 0], turn = 0, scale = [1, 1], fade = 1 } = at((i / N) * T);
    return [...move, turn, ...scale, fade];
  });
  const { at: pivot } = at(0);
  const moves = [0, 1].some((j) => rows.some((r) => Math.abs(r[j]) > 0.05));
  const scales = [3, 4].some((j) => rows.some((r) => Math.abs(r[j] - 1) > 0.001));
  const fades = rows.some((r) => r[5] < 1);
  const turns = rows.some((r) => Math.abs(r[2]) > 0.05);
  const say = (r) => {
    const t = [moves && `translate(${+((r[0] / W) * 100).toFixed(2)}%,${+((r[1] / H) * 100).toFixed(2)}%)`, turns && `rotate(${r1(r[2])}deg)`, scales && `scale(${+r[3].toFixed(3)},${+r[4].toFixed(3)})`].filter(Boolean).join(" ");
    return `transform:${t}${fades ? `;opacity:${+r[5].toFixed(2)}` : ""}`;
  };
  const keys = thinOut(rows, [0.5, 0.5, 0.6, 0.006, 0.006, 0.05]);
  css += `.${name}{transform-origin:${+((pivot[0] / W) * 100).toFixed(2)}% ${+((pivot[1] / H) * 100).toFixed(2)}%;${say(rows[Math.round((0.2 / T) * N)])};animation:${name} ${T}s linear infinite}\n`;
  css += `@keyframes ${name}{${keys.map((i) => `${+((i / N) * 100).toFixed(1)}%{${say(rows[i])}}`).join("")}}\n`;
}
const pct = (t) => `${+((t / T) * 100).toFixed(1)}%`;
css += `.ground{animation:ground ${(STEP * 2).toFixed(1)}s linear infinite}
@keyframes ground{to{transform:translateX(${+((-100 * STRIDE) / (2 * W)).toFixed(3)}%)}}
.eyeHappy{opacity:0}
.eyeOpen,.eyeHappy{animation:eyeOpen ${T}s step-end infinite}
.eyeHappy{animation-name:eyeHappy}
@keyframes eyeOpen{0%{opacity:1}${pct(0.9)}{opacity:0}${pct(1.02)}{opacity:1}${pct(CAUGHT + 0.05)}{opacity:0}${pct(5.1)}{opacity:1}}
@keyframes eyeHappy{0%{opacity:0}${pct(0.9)}{opacity:1}${pct(1.02)}{opacity:0}${pct(CAUGHT + 0.05)}{opacity:1}${pct(5.1)}{opacity:0}}
.dot1,.dot2,.dot3{animation:dot ${(STEP * 2).toFixed(1)}s ease-in-out infinite}
.dot2{animation-delay:${r1(-STEP * 2 + 0.2)}s}
.dot3{animation-delay:${r1(-STEP * 2 + 0.4)}s}
@keyframes dot{0%,60%,100%{transform:none}30%{transform:translateY(-1.6%)}}
/* stands still, balloon in hand */
@media (prefers-reduced-motion:reduce){${Object.keys(parts).map((n) => `.${n}`).join(",")},.ground,.eyeOpen,.eyeHappy,.dot1,.dot2,.dot3{animation:none}}
`;

const dir = "src/components/openingTeddy";
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/story.module.css`, css);
writeFileSync(`${dir}/ink.ts`, `/** Written by scripts/draw-opening-teddy.mjs: change the drawing there. */\nexport const VIEW = { width: ${W}, height: ${H} };\nexport const INK = ${JSON.stringify(ink, null, 1)};\n`);
console.log("css", css.length, "ink", JSON.stringify(ink).length, "caught at", catchAt.map(Math.round), "lost at", slip.map(Math.round));
