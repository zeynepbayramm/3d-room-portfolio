"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/** change of the view between two frames that still counts as moving; about a pixel per second */
const STILL = 3e-5;
/** slower than this it is easing out and already worth a look now and then; faster, things only fly past */
const SLOW = 2e-3;
const EVERY = 150; // ms

/**
 * The view goes on moving after the mouse has stopped, so something else can end up under it.
 * This looks again while the view eases out and once it has settled, in the frames that are drawn anyway.
 */
export default function HoverCheck() {
  const get = useThree((s) => s.get);
  const mouse = useRef<PointerEvent | null>(null);
  const seen = useRef({ pose: new THREE.Matrix4(), moved: false, looked: 0 });

  useEffect(() => {
    const canvas = get().gl.domElement;
    const move = (e: PointerEvent) => {
      mouse.current = e.pointerType === "mouse" && e.target === canvas && !e.buttons ? e : null;
    };
    const gone = () => {
      mouse.current = null;
    };
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", gone);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", gone);
    };
  }, [get]);

  useFrame(({ camera, events }) => {
    const s = seen.current;
    const was = s.pose.elements;
    const change = Math.max(...camera.matrixWorld.elements.map((v, i) => Math.abs(v - was[i])));
    s.pose.copy(camera.matrixWorld);
    const now = performance.now();
    const settled = s.moved && change <= STILL;
    s.moved = change > STILL;
    if (!settled && !(s.moved && change < SLOW && now - s.looked > EVERY)) return;
    s.looked = now;
    const handlers = events.handlers as { onPointerMove?: (e: PointerEvent) => void } | undefined;
    if (mouse.current) handlers?.onPointerMove?.(mouse.current);
  });
  return null;
}
