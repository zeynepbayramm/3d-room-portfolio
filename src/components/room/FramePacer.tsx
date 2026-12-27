"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EASE_OFF } from "@/config/render";
import { isActive } from "@/lib/activity";

/** frames without camera movement before drawing pauses */
const REST_AFTER = 45;
/** moving frames per speed measurement; the first ones of a run are skipped */
const SAMPLE = 60;
const WAKE = ["pointerdown", "pointermove", "wheel", "keydown", "touchstart", "touchmove", "resize", "focus", "room:goto", "room:leave", "room:active"] as const;

/**
 * Drawing pauses while the camera rests and nothing else is active (lib/activity.ts),
 * and starts again with any input. The picture stays on the screen meanwhile.
 * Speed is judged only from frames in which the camera moves; see EASE_OFF for what follows.
 */
export default function FramePacer({ onPainted, onUnusable }: { onPainted: () => void; onUnusable: () => void }) {
  const get = useThree((s) => s.get);
  const seen = useRef({ pose: new THREE.Matrix4(), lens: new THREE.Matrix4(), rest: 0, frames: 0, warm: 0, step: 0, sharp: 0, times: [] as number[] });

  useEffect(() => {
    const { scene } = get();
    // every pass of a frame would otherwise recompute the positions of all objects
    scene.matrixWorldAutoUpdate = false;
    const wake = (e: Event) => {
      // the view leans towards the mouse over the room; elsewhere on the page it changes nothing
      if (e.type === "pointermove" && !(e as PointerEvent).buttons && !(e.target instanceof HTMLCanvasElement)) return;
      // neither does working on the laptop's screen: that is page content, not part of the 3D picture
      const on = e.target instanceof Element ? e.target : null;
      if (on?.closest("[data-mac]") && (e.type !== "keydown" || on.matches("input, textarea"))) return;
      const s = get();
      seen.current.rest = 0;
      if (s.frameloop === "always") return;
      seen.current.warm = 0;
      s.setFrameloop("always");
      s.invalidate();
    };
    for (const e of WAKE) window.addEventListener(e, wake, { capture: true, passive: true });
    return () => {
      scene.matrixWorldAutoUpdate = true;
      for (const e of WAKE) window.removeEventListener(e, wake, { capture: true });
    };
  }, [get]);

  useFrame(({ camera, scene, frameloop, setFrameloop, viewport, setDpr }, delta) => {
    const s = seen.current;
    if (++s.frames === 4) onPainted();
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    // the last trace of a soft stop is smaller than a pixel
    const near = (a: THREE.Matrix4, b: THREE.Matrix4) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) < 1e-5);
    if (near(camera.matrixWorld, s.pose) && near(camera.projectionMatrix, s.lens)) {
      s.warm = 0;
      s.rest++;
      if (s.rest === 8 && s.sharp) {
        setDpr(s.sharp);
        s.sharp = 0;
      }
      if (isActive()) s.rest = Math.min(s.rest, 8);
      if (s.rest > REST_AFTER && s.frames > 120 && frameloop === "always") setFrameloop("demand");
      return;
    }
    s.pose.copy(camera.matrixWorld);
    s.lens.copy(camera.projectionMatrix);
    s.rest = 0;
    if (++s.warm < 6 || s.frames < 90) return;
    if (s.step && !s.sharp) {
      s.sharp = viewport.dpr;
      setDpr(s.sharp * EASE_OFF.steps[s.step - 1].scale);
    }
    s.times.push(delta);
    if (s.times.length < SAMPLE) return;
    const fps = 1 / [...s.times].sort((a, b) => a - b)[SAMPLE / 2];
    s.times.length = 0;
    const next = EASE_OFF.steps[s.step];
    if (next && fps < next.below) {
      s.step++;
      if (s.sharp) setDpr(s.sharp * next.scale);
    } else if (!next && fps < EASE_OFF.unusableFps) onUnusable();
  });
  return null;
}
