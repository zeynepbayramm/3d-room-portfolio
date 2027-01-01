import * as THREE from "three";
import { makeNoise2D, mulberry32 } from "./random";

/**
 * Procedural linen: a tiling normal map of over-under threads with uneven thickness.
 * Built once in the browser, so it adds nothing to the download. These are the pixels; weaveNormalMap makes them a texture.
 */
export function weaveNormals(size = 512, threads = 36, strength = 2.6) {
  const rnd = mulberry32(73);
  const noise = makeNoise2D(5);
  const warp = Array.from({ length: threads }, () => 0.75 + rnd() * 0.5);
  const weft = Array.from({ length: threads }, () => 0.75 + rnd() * 0.5);
  const h = new Float32Array(size * size);
  const cell = size / threads;
  // position across a thread: the same for a whole row or column
  const arch = Float64Array.from({ length: size }, (_, x) => Math.sin((x / cell - Math.floor(x / cell)) * Math.PI));
  const round = arch.map((s) => s ** 0.6);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = Math.floor(x / cell);
      const j = Math.floor(y / cell);
      const over = (i + j) % 2 === 0;
      // the thread on top arches along its length and is round across it
      const a = over ? round[x] * (0.55 + 0.45 * arch[y]) * warp[i] : round[y] * (0.55 + 0.45 * arch[x]) * weft[j];
      h[y * size + x] = a + noise((x / size) * 60, (y / size) * 60) * 0.12;
    }
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const l = Math.hypot(dx, dy, 2);
      const k = (y * size + x) * 4;
      data[k] = (dx / l) * 127 + 128;
      data[k + 1] = (dy / l) * 127 + 128;
      data[k + 2] = (2 / l) * 127 + 128;
      data[k + 3] = 255;
    }
  return { data, size };
}

export function weaveNormalMap({ data, size }: ReturnType<typeof weaveNormals>) {
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
