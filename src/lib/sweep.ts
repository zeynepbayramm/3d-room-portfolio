import * as THREE from "three";

/** Half width along the plane's normal, half thickness within the plane, at `t` = 0…1 along the path. */
type Section = (t: number) => [wide: number, thick: number];

type SweepOpts = {
  /** normal of the plane the path lies in; the section's width runs along it */
  normal: THREE.Vector3;
  section: Section;
  closed?: boolean;
  /** steps along the path and around the section */
  steps?: number;
  sides?: number;
  /** 2 = ellipse, larger = flatter faces with rounded edges */
  square?: number;
  /** metres per texture repeat; UVs follow the surface so a weave or grain keeps its scale */
  texSize?: number;
};

/**
 * Smooth solid along a flat path: frames, bands, brackets and hooks. The section can change on the way,
 * and open ends are rounded off, so nothing looks like a cut pipe.
 */
export function sweep(path: THREE.Vector3[], { normal, section, closed = false, steps = 64, sides = 14, square = 3, texSize = 1 }: SweepOpts) {
  const curve = new THREE.CatmullRomCurve3(path, closed, "centripetal");
  curve.arcLengthDivisions = steps * 4;
  const length = curve.getLength();
  const n = normal.clone().normalize();

  // rings: [position along the path 0…1, size of the section, push beyond the end in metres]
  const rings: [number, number, number][] = [];
  const CAP = 5;
  const end = (t: number, dir: number) =>
    Array.from({ length: CAP }, (_, i): [number, number, number] => {
      const a = (i / CAP) * (Math.PI / 2);
      return [t, Math.max(Math.sin(a), 0.001), dir * Math.cos(a) * Math.min(...section(t))];
    });
  if (!closed) rings.push(...end(0, -1));
  for (let i = 0; i <= steps; i++) rings.push([i / steps, 1, 0]);
  if (!closed) rings.push(...end(1, 1).reverse());

  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const at = new THREE.Vector3();
  const round = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square);
  for (const [t, size, push] of rings) {
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tangent);
    side.crossVectors(tangent, n).normalize();
    const [wide, thick] = section(t);
    const around = 4 * (wide + thick);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      at.copy(p)
        .addScaledVector(n, round(Math.cos(a)) * wide * size)
        .addScaledVector(side, round(Math.sin(a)) * thick * size)
        .addScaledVector(tangent, push);
      position.push(at.x, at.y, at.z);
      uv.push((t * length + push) / texSize, ((j / sides) * around) / texSize);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * row + j;
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return smooth(geo, row, closed ? rings.length : 0);
}

/** Vertex normals without a visible seam where the section, or a closed path, meets itself. */
function smooth(geo: THREE.BufferGeometry, row: number, closedRings: number) {
  geo.computeVertexNormals();
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const share = (i: number, j: number) => {
    a.fromBufferAttribute(nor, i).add(b.fromBufferAttribute(nor, j)).normalize();
    nor.setXYZ(i, a.x, a.y, a.z);
    nor.setXYZ(j, a.x, a.y, a.z);
  };
  for (let i = 0; i < nor.count; i += row) share(i, i + row - 1);
  if (closedRings) for (let j = 0; j < row; j++) share(j, (closedRings - 1) * row + j);
  return geo;
}

/** Bends a flat piece around the vertical axis: x² times `amount` towards -z, as spectacle fronts follow the face. */
export function bendBack(geo: THREE.BufferGeometry, amount: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute;
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, pos.getZ(i) - amount * x * x);
    n.fromBufferAttribute(nor, i);
    n.x += 2 * amount * x * n.z;
    n.normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return geo;
}
