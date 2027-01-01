"use client";

import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

type Props = {
  name: string;
  /** target height in meters; the model is uniformly scaled to it */
  height: number;
  position?: [number, number, number];
  rotationY?: number;
  tint?: string;
};

export const modelFile = (name: string) => `/models/${name}/${name}.glb`;

/** Loads a Poly Haven model (compressed with `npm run assets`), normalises it to a real-world height and sits it on y = 0. */
export default function GLBProp({ name, height, position = [0, 0, 0], rotationY = 0, tint }: Props) {
  const { scene } = useGLTF(modelFile(name));
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.map) mat.map.anisotropy = 8;
        if (tint && mat?.color) mat.color.set(tint);
        if (mat?.alphaTest === 0 && mat.transparent) mat.alphaTest = 0.4;
      }
    });
    const box = new THREE.Box3().setFromObject(c);
    const s = height / (box.max.y - box.min.y);
    c.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(c);
    const center = b2.getCenter(new THREE.Vector3());
    c.position.set(-center.x, -b2.min.y, -center.z);
    const g = new THREE.Group();
    g.add(c);
    return g;
  }, [scene, height, tint]);
  return <primitive object={obj} position={position} rotation={[0, rotationY, 0]} />;
}
