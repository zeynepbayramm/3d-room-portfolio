import * as THREE from "three";
import { inPortions } from "./portions";

/**
 * Joins the furniture into a few big meshes, one per material, so a frame needs
 * dozens of draw calls instead of hundreds. Nothing in the room moves, so positions are baked in.
 *
 * Left alone: instanced or transparent meshes, anything clickable, and objects marked `userData.live`.
 * Objects under `userData.fine` are too small to matter in the blurred floor and go to layer FINE,
 * which the visitor's camera sees and the floor reflection does not.
 */
export const FINE = 1;

type Mesh = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
type Fiber = { __r3f?: { eventCount?: number; handlers?: object } };

const inherits = (o: THREE.Object3D | null, flag: string): boolean => !!o && (!!o.userData[flag] || inherits(o.parent, flag));
const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));

function joinable(o: THREE.Object3D): o is Mesh {
  const m = o as THREE.Mesh & THREE.InstancedMesh & THREE.SkinnedMesh;
  if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || Array.isArray(m.material)) return false;
  if (m.material.transparent || m.renderOrder || !shown(m) || inherits(m, "live")) return false;
  if (Object.keys((m as Fiber).__r3f?.handlers ?? {}).length) return false;
  const g = m.geometry;
  const whole = g.drawRange.start === 0 && g.drawRange.count === Infinity;
  return whole && !g.attributes.tangent && !Object.keys(g.morphAttributes).length;
}

/** Plain painted surfaces differ only by colour, which can travel with the vertices. */
function plainKey(m: THREE.Material) {
  const s = m as THREE.MeshStandardMaterial;
  if (s.type !== "MeshStandardMaterial" || s.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey || s.vertexColors) return null;
  if (s.map || s.normalMap || s.roughnessMap || s.metalnessMap || s.aoMap || s.bumpMap || s.emissiveMap || s.alphaMap || s.envMap) return null;
  if (s.alphaTest || s.emissive.getHex() || s.flatShading || !s.toneMapped || !s.depthWrite) return null;
  return `plain:${s.roughness}:${s.metalness}:${s.side}:${s.shadowSide}:${s.envMapIntensity}`;
}

function join(meshes: Mesh[], bakeColor: boolean) {
  let vertices = 0;
  let corners = 0;
  for (const { geometry: g } of meshes) {
    vertices += g.attributes.position.count;
    corners += g.index ? g.index.count : g.attributes.position.count;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = bakeColor ? null : new Float32Array(vertices * 2);
  const color = bakeColor || meshes[0].material.vertexColors ? new Float32Array(vertices * 3) : null;
  const index = new Uint32Array(corners);
  const v = new THREE.Vector3();
  const n = new THREE.Matrix3();
  let at = 0;
  let c = 0;
  for (const mesh of meshes) {
    const { geometry: g, matrixWorld } = mesh;
    const { position: p, normal: nn, uv: t, color: col } = g.attributes;
    const paint = bakeColor ? (mesh.material as THREE.MeshStandardMaterial).color : null;
    n.getNormalMatrix(matrixWorld);
    for (let i = 0; i < p.count; i++) {
      const k = at + i;
      v.fromBufferAttribute(p, i).applyMatrix4(matrixWorld).toArray(position, k * 3);
      v.fromBufferAttribute(nn, i).applyMatrix3(n).normalize().toArray(normal, k * 3);
      if (uv && t) {
        uv[k * 2] = t.getX(i);
        uv[k * 2 + 1] = t.getY(i);
      }
      if (paint) paint.toArray(color!, k * 3);
      else if (color) {
        color[k * 3] = col ? col.getX(i) : 1;
        color[k * 3 + 1] = col ? col.getY(i) : 1;
        color[k * 3 + 2] = col ? col.getZ(i) : 1;
      }
    }
    const count = g.index ? g.index.count : p.count;
    const mirrored = matrixWorld.determinant() < 0;
    for (let i = 0; i < count; i++) {
      const j = mirrored ? i - (i % 3) + (2 - (i % 3)) : i;
      index[c++] = at + (g.index ? g.index.getX(j) : j);
    }
    at += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(position, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  if (uv) out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (color) out.setAttribute("color", new THREE.BufferAttribute(color, 3));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

/**
 * Adds the joined meshes to `into` and hides the originals, a few at a time.
 * `done` tells whether it got to the end, `undo` takes everything back, also halfway.
 */
export function joinStatic(root: THREE.Object3D, into: THREE.Object3D) {
  root.updateWorldMatrix(true, true);
  const groups = new Map<string, Mesh[]>();
  const fineOnly: THREE.Object3D[] = [];
  root.traverse((o) => {
    const fine = inherits(o, "fine");
    if (!joinable(o)) {
      if (fine && (o as THREE.Mesh).isMesh) fineOnly.push(o);
      return;
    }
    const key = [plainKey(o.material) ?? o.material.uuid, o.castShadow, o.receiveShadow, fine].join("|");
    const g = groups.get(key);
    if (g) g.push(o);
    else groups.set(key, [o]);
  });

  const made: Mesh[] = [];
  const paints: THREE.Material[] = [];
  const hidden: THREE.Object3D[] = [];
  let wanted = true;
  const joinGroup = ([key, meshes]: [string, Mesh[]]) => {
    const fine = key.endsWith("true");
    if (meshes.length === 1) {
      if (fine) fineOnly.push(meshes[0]);
      return;
    }
    const plain = key.startsWith("plain:");
    let material = meshes[0].material;
    if (plain) {
      const m = (material as THREE.MeshStandardMaterial).clone();
      m.color.set("#ffffff");
      m.vertexColors = true;
      paints.push((material = m));
    }
    const mesh: Mesh = new THREE.Mesh(join(meshes, plain), material);
    mesh.castShadow = meshes[0].castShadow;
    mesh.receiveShadow = meshes[0].receiveShadow;
    mesh.matrixAutoUpdate = false;
    if (fine) mesh.layers.set(FINE);
    into.add(mesh);
    made.push(mesh);
    for (const o of meshes) {
      o.layers.disableAll();
      hidden.push(o);
    }
  };
  const done = inPortions(groups, joinGroup, () => wanted).then(() => {
    if (wanted) for (const o of fineOnly) o.layers.set(FINE);
    return wanted;
  });

  const undo = () => {
    wanted = false;
    for (const m of made) {
      into.remove(m);
      m.geometry.dispose();
    }
    for (const m of paints) m.dispose();
    for (const o of [...hidden, ...fineOnly]) o.layers.set(0);
  };
  return { done, undo };
}
