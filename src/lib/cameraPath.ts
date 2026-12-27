import * as THREE from "three";
import { HD, HW, OBSTACLES } from "@/config/room";

/** Body radius of the visitor. */
const RADIUS = 0.24;
const WALL_GAP = 0.02;
const CELL = 0.1;
/** Two close-ups nearer than this (m) are joined directly, without stepping back to the floor. */
const LEAN = 1.6;

/** Free space around a visitor at (x, z); negative when they would touch a wall or furniture. */
function clearance(x: number, z: number) {
  let free = Math.min(HW - Math.abs(x), HD - Math.abs(z)) - RADIUS - WALL_GAP;
  for (const [x0, x1, z0, z1] of OBSTACLES) {
    const dx = Math.max(x0 - x, x - x1);
    const dz = Math.max(z0 - z, z - z1);
    const d = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
    free = Math.min(free, d - RADIUS);
  }
  return free;
}

const blocked = (x: number, z: number) => clearance(x, z) < 0;

type P = [number, number];

function clear(a: P, b: P) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
  }
  return true;
}

const NX = Math.ceil((HW * 2) / CELL) + 1;
const NZ = Math.ceil((HD * 2) / CELL) + 1;
const at = (i: number): P => [-HW + (i % NX) * CELL, -HD + Math.floor(i / NX) * CELL];

/** Closest free floor cell, or -1. */
function nearestFree(p: P) {
  let best = -1;
  let bd = Infinity;
  for (let i = 0; i < NX * NZ; i++) {
    const q = at(i);
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < bd && !blocked(...q)) [bd, best] = [d, i];
  }
  return best;
}

/** Shortest walk between two floor points around the furniture (A* on a grid, then straightened). */
function walk(from: P, to: P): P[] {
  if (clear(from, to)) return [from, to];
  // already leaning over the furniture: move straight across to the next close-up
  if (blocked(...from) && blocked(...to) && Math.hypot(to[0] - from[0], to[1] - from[1]) < LEAN) return [from, to];
  const free = Array.from({ length: NX * NZ }, (_, i) => !blocked(...at(i)));
  const start = nearestFree(from);
  const goal = nearestFree(to);
  if (start < 0 || goal < 0) return [from, to];

  const h = (i: number) => Math.hypot(at(i)[0] - at(goal)[0], at(i)[1] - at(goal)[1]);
  const cost = new Map([[start, 0]]);
  const prev = new Map<number, number>();
  const open = new Set([start]);
  while (open.size) {
    let cur = -1;
    let bf = Infinity;
    for (const i of open) {
      const f = cost.get(i)! + h(i);
      if (f < bf) [bf, cur] = [f, i];
    }
    if (cur === goal) break;
    open.delete(cur);
    const cx = cur % NX;
    const cz = Math.floor(cur / NX);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        const z = cz + dz;
        if ((!dx && !dz) || x < 0 || z < 0 || x >= NX || z >= NZ) continue;
        const next = z * NX + x;
        if (!free[next]) continue;
        const c = cost.get(cur)! + Math.hypot(dx, dz) * CELL;
        if (c < (cost.get(next) ?? Infinity)) {
          cost.set(next, c);
          prev.set(next, cur);
          open.add(next);
        }
      }
  }
  if (!cost.has(goal)) return [from, to];

  const cells: P[] = [];
  for (let i: number | undefined = goal; i !== undefined; i = prev.get(i)) cells.unshift(at(i));
  const pts: P[] = [from, ...cells, to];
  const out: P[] = [from];
  for (let i = 0; i < pts.length - 1; ) {
    let j = pts.length - 1;
    while (j > i + 1 && !clear(pts[i], pts[j])) j--;
    out.push(pts[j]);
    i = j;
  }
  return out;
}

/** Smooth walking line between two camera positions; eye height changes evenly along the way. */
export function planPath(from: THREE.Vector3, to: THREE.Vector3) {
  const flat = walk([from.x, from.z], [to.x, to.z]);
  const run = [0];
  for (let i = 1; i < flat.length; i++) run.push(run[i - 1] + Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]));
  const total = run[run.length - 1] || 1;
  const pts = flat.map(([x, z], i) => new THREE.Vector3(x, from.y + (to.y - from.y) * (run[i] / total), z));
  pts[pts.length - 1].copy(to);
  return new THREE.CatmullRomCurve3(pts, false, "centripetal");
}

/** A value that eases to its target like a critically damped spring: no overshoot, same result at any frame rate. */
export class Spring {
  velocity = 0;
  constructor(public value: number) {}
  step(target: number, omega: number, dt: number) {
    const d = this.value - target;
    const e = Math.exp(-omega * dt);
    const k = (this.velocity + omega * d) * dt;
    this.velocity = (this.velocity - omega * k) * e;
    this.value = target + (d + k) * e;
  }
  jump(value: number) {
    this.value = value;
    this.velocity = 0;
  }
}
