"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import type * as THREE from "three";
import { FINE, joinStatic } from "@/lib/batch";

/** Draws the furniture inside it as a few joined meshes (see lib/batch.ts). */
export default function StaticRoom({ children }: { children: ReactNode }) {
  const source = useRef<THREE.Group>(null);
  const joined = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => camera.layers.enable(FINE), [camera]);
  useLayoutEffect(() => joinStatic(source.current!, joined.current!), []);
  return (
    <>
      <group ref={source}>{children}</group>
      <group ref={joined} />
    </>
  );
}
