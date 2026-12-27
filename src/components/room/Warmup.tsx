"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Compiles the room's shaders while the loader is still showing. The browser does
 * this side by side in the background, where the first frame would do them one by one.
 * Sits after the scene inside <Suspense>, so every model and texture is in by then.
 */
export default function Warmup({ offscreen, onDone }: { offscreen: boolean; onDone: () => void }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    let alive = true;
    const { gl, scene, camera } = get();
    // shaders differ between drawing to the screen and to the effects' buffer
    const target = offscreen ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) : null;
    gl.setRenderTarget(target);
    const compiled = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    const done = () => {
      target?.dispose();
      if (alive) onDone();
    };
    compiled.then(done, done);
    return () => {
      alive = false;
    };
    // once, at the start: a later change of tier compiles on the fly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
