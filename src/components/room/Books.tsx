"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mulberry32, pick, range } from "@/lib/random";
import { Mat } from "./materials";
import { bookSpineTexture } from "@/lib/canvasTextures";

const COLORS = ["#f7f4ee", "#fbfaf7", "#efe7da", "#e3d8c6", "#d9e2d6", "#f3d9d5", "#d6e2ea", "#e9bfbc", "#f0dcd5", "#e6c9bf", "#ffffff", "#ece9e4", "#cfd3d4", "#dcc9ab"];

type Props = {
  position?: [number, number, number];
  rotationY?: number;
  /** length of the row along local x */
  length: number;
  maxH?: number;
  minH?: number;
  depth?: number;
  seed?: number;
  /** fraction of the row filled with books (rest left empty on the right for objects) */
  fill?: number;
  lean?: boolean;
  /** lie one stack flat at the end */
  stack?: boolean;
};

/**
 * Row of standing books rendered as ONE InstancedMesh. Local origin = left-bottom-centre of the row,
 * books sit on y = 0 and run along +x.
 */
export default function Books({ position = [0, 0, 0], rotationY = 0, length, maxH = 0.3, minH = 0.2, depth = 0.19, seed = 1, fill = 1, lean = false, stack = false }: Props) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const pageRef = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => bookSpineTexture(), []);
  const { out: items, pages } = useMemo(() => {
    const rnd = mulberry32(seed * 131 + 7);
    const out: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const pages: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    let x = 0;
    const limit = length * fill;
    while (x < limit - 0.03) {
      const w = range(rnd, 0.026, 0.055);
      const h = range(rnd, minH, maxH);
      const d = depth * range(rnd, 0.82, 1);
      if (x + w > limit) break;
      dummy.position.set(x + w / 2, h / 2, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w * 0.96, h, d);
      dummy.updateMatrix();
      out.push({ m: dummy.matrix.clone(), c: new THREE.Color(pick(rnd, COLORS)) });
      // paper block: a sliver above the cover, so rows read as books and not as painted boxes
      dummy.position.set(x + w / 2, h / 2 + 0.0012, -0.004);
      dummy.scale.set(w * 0.74, h, d * 0.95);
      dummy.updateMatrix();
      pages.push(dummy.matrix.clone());
      x += w;
    }
    if (lean && out.length) {
      // last book leans on its neighbour
      const w = 0.04;
      const h = maxH * 0.95;
      dummy.position.set(x + h * 0.18, h / 2 - 0.004, 0);
      dummy.rotation.set(0, 0, -0.36);
      dummy.scale.set(w, h, depth * 0.9);
      dummy.updateMatrix();
      out.push({ m: dummy.matrix.clone(), c: new THREE.Color(pick(rnd, COLORS)) });
    }
    if (stack) {
      let y = 0;
      const sx = length - 0.12;
      for (let i = 0; i < 3; i++) {
        const t = range(rnd, 0.028, 0.04);
        dummy.position.set(sx + range(rnd, -0.01, 0.01), y + t / 2, 0);
        dummy.rotation.set(0, range(rnd, -0.2, 0.2), 0);
        dummy.scale.set(0.2 - i * 0.012, t, depth * 0.85);
        dummy.updateMatrix();
        out.push({ m: dummy.matrix.clone(), c: new THREE.Color(pick(rnd, COLORS)) });
        y += t;
      }
    }
    return { out, pages };
  }, [length, maxH, minH, depth, seed, fill, lean, stack]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((it, i) => {
      mesh.setMatrixAt(i, it.m);
      mesh.setColorAt(i, it.c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    const paper = pageRef.current;
    if (!paper) return;
    pages.forEach((m, i) => paper.setMatrixAt(i, m));
    paper.instanceMatrix.needsUpdate = true;
  }, [items, pages]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={tex} roughness={0.72} />
      </instancedMesh>
      <instancedMesh key={`p${pages.length}`} ref={pageRef} args={[undefined, undefined, pages.length]} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <Mat m="linen" />
      </instancedMesh>
    </group>
  );
}
