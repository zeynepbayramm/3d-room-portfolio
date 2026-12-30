import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeNoise2D, mulberry32 } from "./random";

type Axis = "x" | "y" | "z";

// Box face order in three.js: +x, -x, +y, -y, +z, -z. For each face: [u axis, v axis]
const FACE_AXES: [Axis, Axis][] = [
  ["z", "y"],
  ["z", "y"],
  ["x", "z"],
  ["x", "z"],
  ["x", "y"],
  ["x", "y"],
];

const boxCache = new Map<string, THREE.BufferGeometry>();

/**
 * Rounded box whose UVs are expressed in world meters (divided by `texSize`)
 * so wood grain/fabric weave keeps a constant scale on every face.
 * `grain` = the axis along which the texture's U direction should run.
 */
export function makeBox(
  w: number,
  h: number,
  d: number,
  { radius = 0.004, segments = 2, texSize = 1, grain }: { radius?: number; segments?: number; texSize?: number; grain?: Axis } = {}
) {
  const key = [w, h, d, radius, segments, texSize, grain].join("|");
  const cached = boxCache.get(key);
  if (cached) return cached;
  const geo: THREE.BufferGeometry =
    radius > 0 ? new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const size = { x: w, y: h, z: d };
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const perFace = uv.count / 6;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / perFace);
    const [ua, va] = FACE_AXES[face];
    let u = uv.getX(i) * size[ua];
    let v = uv.getY(i) * size[va];
    if (grain && grain === va) [u, v] = [v, u];
    uv.setXY(i, u / texSize, v / texSize);
  }
  uv.needsUpdate = true;
  boxCache.set(key, geo);
  return geo;
}

/** Outline of a rectangle with round corners, centred on the origin, counter-clockwise. */
export function roundedOutline(w: number, h: number, r: number, perCorner = 10) {
  const out: THREE.Vector2[] = [];
  for (let c = 0; c < 4; c++) {
    const x = (w / 2 - r) * (c === 0 || c === 3 ? 1 : -1);
    const y = (h / 2 - r) * (c < 2 ? 1 : -1);
    for (let i = 0; i <= perCorner; i++) {
      const a = (c + i / perCorner) * (Math.PI / 2);
      out.push(new THREE.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r));
    }
  }
  return out;
}

/** Flat rectangle with round corners, facing +z, with the same UVs as a PlaneGeometry. */
export function roundedPlane(w: number, h: number, r: number) {
  const geo = new THREE.ShapeGeometry(new THREE.Shape(roundedOutline(w, h, r)));
  const { position, uv } = geo.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return geo;
}

/**
 * Puffy pillow / cushion. Width along x, height along y, thickness along z.
 * Edges collapse to a seam, centre bulges, corners pinch slightly.
 */
export function pillowGeometry(w: number, h: number, t: number, { seg = 24, pinch = 0.08, seed = 3, lumpy = 0.06 } = {}) {
  let geo: THREE.BufferGeometry = new THREE.BoxGeometry(w, h, t, seg, seg, 2);
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  geo = mergeVertices(geo);
  const noise = makeNoise2D(seed);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const u = THREE.MathUtils.clamp(x / (w / 2), -1, 1);
    const v = THREE.MathUtils.clamp(y / (h / 2), -1, 1);
    const puff = Math.pow(Math.max(0, 1 - u * u), 0.55) * Math.pow(Math.max(0, 1 - v * v), 0.55);
    const n = 1 + noise(u * 2.2 + 5, v * 2.2) * lumpy;
    const nz = Math.sign(z) * (t / 2) * Math.max(puff * n, 0.035);
    const nx = x * (1 - pinch * v * v) + noise(v * 3, 9) * 0.004;
    const ny = y * (1 - pinch * u * u) + noise(u * 3, 2) * 0.004;
    pos.setXYZ(i, nx, ny, nz);
    uvs[i * 2] = (x / w + 0.5) * w;
    uvs[i * 2 + 1] = (y / h + 0.5) * h;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

type DrapeOpts = {
  /** width of the surface the cloth rests on (x) */
  topW: number;
  /** covered length along z on the top surface (from head edge z=0 to foot edge z=topL) */
  topL: number;
  dropL?: number;
  dropR?: number;
  dropFoot?: number;
  dropHead?: number;
  edgeR?: number;
  wrinkle?: number;
  folds?: number;
  seed?: number;
  segX?: number;
  segZ?: number;
  /** meters per texture repeat */
  texSize?: number;
};

/**
 * Cloth draped over a box-shaped surface (mattress). Lies on y = 0 and
 * hangs down on the chosen sides with soft rounded edges, wrinkles and folds.
 * Origin: centre of the head edge (x = 0, z = 0).
 */
export function drapedCloth({
  topW,
  topL,
  dropL = 0.25,
  dropR = 0.25,
  dropFoot = 0.25,
  dropHead = 0,
  edgeR = 0.06,
  wrinkle = 0.012,
  folds = 0.018,
  seed = 7,
  segX = 90,
  segZ = 110,
  texSize = 1,
}: DrapeOpts) {
  const noise = makeNoise2D(seed);
  const x0 = -(topW / 2 + dropL);
  const x1 = topW / 2 + dropR;
  const z0 = -dropHead;
  const z1 = topL + dropFoot;
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, segX, segZ);
  geo.rotateX(-Math.PI / 2); // plane now in xz, +z toward foot after flip below
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const quarter = (edgeR * Math.PI) / 2;

  // fold one axis: s = unrolled distance beyond the edge (>= 0)
  const fold = (e: number) => {
    if (e <= 0) return { out: e, y: 0, hang: 0 };
    if (e < quarter) {
      const a = e / edgeR;
      return { out: edgeR * Math.sin(a), y: -edgeR * (1 - Math.cos(a)), hang: 0 };
    }
    const rest = e - quarter;
    return { out: edgeR + rest * 0.06, y: -edgeR - rest, hang: rest };
  };

  for (let i = 0; i < pos.count; i++) {
    // flat (unrolled) coordinates: plane spans [-W/2, W/2] × [-L/2, L/2] → remap to [x0,x1] × [z0,z1]
    const fx = x0 + (pos.getX(i) + (x1 - x0) / 2);
    const fzz = z0 + (pos.getZ(i) + (z1 - z0) / 2);

    let X = fx;
    let Z = fzz;
    let Y = 0;
    let hangX = 0;
    let hangZ = 0;

    if (fx > topW / 2) {
      const f = fold(fx - topW / 2);
      X = topW / 2 + f.out;
      Y = Math.min(Y, f.y);
      hangX = f.hang;
    } else if (fx < -topW / 2) {
      const f = fold(-topW / 2 - fx);
      X = -topW / 2 - f.out;
      Y = Math.min(Y, f.y);
      hangX = f.hang;
    }
    if (fzz > topL) {
      const f = fold(fzz - topL);
      Z = topL + f.out;
      Y = Math.min(Y, f.y);
      hangZ = f.hang;
    } else if (fzz < 0) {
      const f = fold(-fzz);
      Z = -f.out;
      Y = Math.min(Y, f.y);
      hangZ = f.hang;
    }

    // corner flare so overlapping corners fan out instead of stacking
    if (hangX > 0 && hangZ > 0) {
      const m = Math.min(hangX, hangZ);
      X += Math.sign(X) * m * 0.35;
      Z += Math.sign(Z - topL / 2) * m * 0.35;
    }

    // top wrinkles, fading at the edges
    const onTop = Y > -0.001 ? 1 : 0.3;
    Y += noise(fx * 5.5, fzz * 5.5) * wrinkle * onTop + noise(fx * 17, fzz * 17) * wrinkle * 0.25;

    // vertical folds on hanging parts
    if (hangX > 0) X += Math.sign(X) * Math.sin(fzz * 19 + noise(fzz * 3, 1) * 3) * folds * Math.min(1, hangX * 6);
    if (hangZ > 0) Z += Math.sign(Z - topL / 2) * Math.sin(fx * 19 + noise(fx * 3, 4) * 3) * folds * Math.min(1, hangZ * 6);

    pos.setXYZ(i, X, Y, Z);
    uv.setXY(i, (fx - x0) / texSize, (fzz - z0) / texSize);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Pleated curtain panel hanging from y = 0 downward (width along x). */
export function curtainGeometry(w: number, h: number, { pleat = 0.11, depth = 0.035, seed = 2 } = {}) {
  const noise = makeNoise2D(seed);
  const geo = new THREE.PlaneGeometry(w, h, Math.ceil(w / 0.012), 24);
  geo.translate(0, -h / 2, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = -y / h; // 0 top → 1 bottom
    const amp = depth * (0.75 + 0.25 * noise(x * 4, y * 2)) * (1 + t * 0.25);
    const z = Math.sin((x / pleat) * Math.PI * 2 + noise(x * 2, y) * 0.6) * amp;
    pos.setXYZ(i, x * (1 + t * 0.03), y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Heart-shaped pothos leaf (length ~1 along +y from the stem), slightly cupped. */
export function pothosLeafGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.35, -0.12, 0.62, 0.25, 0.42, 0.6);
  s.bezierCurveTo(0.3, 0.8, 0.1, 0.92, 0, 1);
  s.bezierCurveTo(-0.1, 0.92, -0.3, 0.8, -0.42, 0.6);
  s.bezierCurveTo(-0.62, 0.25, -0.35, -0.12, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, -x * x * 0.55 + Math.sin(y * Math.PI) * 0.05 - y * y * 0.12);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Monstera deliciosa leaf with edge slits and small fenestrations. Length 1 along +y. */
export function monsteraLeafGeometry(seed = 1) {
  const rnd = mulberry32(seed);
  const pts: THREE.Vector2[] = [];
  const N = 260;
  const slitsPerSide = 6;
  for (let i = 0; i <= N; i++) {
    const t = i / N; // 0..1 going around: right side up then left side down
    const ang = t * Math.PI * 2;
    // heart outline (base notch at bottom)
    const side = ang < Math.PI ? 1 : -1;
    const a = ang < Math.PI ? ang : Math.PI * 2 - ang; // 0..PI from base to tip
    const along = (1 - Math.cos(a)) / 2; // 0 base → 1 tip
    const width = Math.sin(a) * 0.55 * (1 - along * 0.25) + Math.sin(a * 0.5) * 0.08;
    let x = side * width;
    let y = along * 1.0 - 0.06 * Math.sin(a) + (a < 0.25 ? -0.08 * (1 - a / 0.25) : 0);
    // slits: narrow wedges cutting toward the midrib
    const sp = along * (slitsPerSide + 1);
    const local = sp - Math.floor(sp);
    if (along > 0.12 && along < 0.88 && Math.abs(local - 0.5) < 0.06) {
      const depth = 0.55 + rnd() * 0.08;
      x *= 1 - depth;
      y -= 0.02;
    }
    pts.push(new THREE.Vector2(x, y));
  }
  const shape = new THREE.Shape(pts);
  // small oval holes near the midrib
  for (let k = 0; k < 4; k++) {
    for (const side of [-1, 1]) {
      const yy = 0.25 + k * 0.15 + 0.07;
      const xx = side * (0.12 + rnd() * 0.03);
      const hole = new THREE.Path();
      hole.absellipse(xx, yy, 0.022, 0.035, 0, Math.PI * 2, false, 0);
      shape.holes.push(hole);
    }
  }
  const geo = new THREE.ShapeGeometry(shape, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // droop toward the tip + slight cupping across the midrib
    pos.setZ(i, -y * y * 0.35 - Math.abs(x) * 0.12 + x * x * 0.1);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Generic elongated leaf (for small plants / dried stems). */
export function simpleLeafGeometry(width = 0.35, curl = 0.25) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width, 0.4, 0, 1);
  s.quadraticCurveTo(-width, 0.4, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, -y * y * curl - Math.abs(x) * 0.15);
  }
  geo.computeVertexNormals();
  return geo;
}
