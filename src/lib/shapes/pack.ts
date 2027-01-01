import * as THREE from "three";

/** What a worker can hand over: plain objects, lists and number arrays, with each geometry flattened to its arrays. */
export type Packed = unknown;
type Numbers = THREE.TypedArray;
type Flat = { flatGeometry: true; index: Numbers | null; attributes: Record<string, { array: Numbers; itemSize: number }> };

const isFlat = (v: object): v is Flat => "flatGeometry" in v;

/** Flattens a value; the contents of `move` are handed over without copying. */
export function pack(value: unknown, move: Set<Transferable>): Packed {
  if (value instanceof THREE.BufferGeometry) {
    const attributes: Flat["attributes"] = {};
    for (const [name, a] of Object.entries(value.attributes as Record<string, THREE.BufferAttribute>)) {
      move.add(a.array.buffer as ArrayBuffer);
      attributes[name] = { array: a.array as Numbers, itemSize: a.itemSize };
    }
    if (value.index) move.add(value.index.array.buffer as ArrayBuffer);
    return { flatGeometry: true, index: (value.index?.array as Numbers) ?? null, attributes } satisfies Flat;
  }
  if (ArrayBuffer.isView(value)) {
    move.add(value.buffer as ArrayBuffer);
    return value;
  }
  if (value instanceof ImageBitmap) {
    move.add(value);
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => pack(v, move));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pack(v, move)]));
  return value;
}

export function unpack(value: Packed): unknown {
  if (!value || typeof value !== "object" || ArrayBuffer.isView(value) || value instanceof ImageBitmap) return value;
  if (Array.isArray(value)) return value.map(unpack);
  if (!isFlat(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, unpack(v)]));
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(value.attributes)) g.setAttribute(name, new THREE.BufferAttribute(a.array, a.itemSize));
  if (value.index) g.setIndex(new THREE.BufferAttribute(value.index, 1));
  return g;
}
