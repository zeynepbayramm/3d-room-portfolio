"use client";

import { Children, startTransition, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import type * as THREE from "three";
import { FINE, joinStatic } from "@/lib/batch";

/**
 * Draws the furniture inside it as a few joined meshes (see lib/batch.ts).
 * The children are put up one after another, so that the page never stands still for the whole room.
 */
export default function StaticRoom({ children, onBuilt }: { children: ReactNode; onBuilt?: () => void }) {
  const source = useRef<THREE.Group>(null);
  const joined = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  const parts = Children.toArray(children);
  const [up, setUp] = useState(1);
  const complete = up >= parts.length;
  useLayoutEffect(() => camera.layers.enable(FINE), [camera]);
  useEffect(() => {
    if (complete) return;
    // a transition, so that a part whose model is still on its way does not hide the others
    const t = setTimeout(() => startTransition(() => setUp(up + 1)));
    return () => clearTimeout(t);
  }, [up, complete]);
  useEffect(() => {
    if (!complete) return;
    const { done, undo } = joinStatic(source.current!, joined.current!);
    void done.then((finished) => finished && onBuilt?.());
    return undo;
    // once, when everything stands
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete]);
  return (
    <>
      <group ref={source}>{parts.slice(0, up)}</group>
      <group ref={joined} />
    </>
  );
}
