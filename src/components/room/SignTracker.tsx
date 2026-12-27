"use client";

import { useCallback, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSigns, signParts, signTracker } from "@/lib/signs";

const v = new THREE.Vector3();
type P = [number, number];

/** Outline around the points on the screen (Andrew's monotone chain). */
function outline(points: P[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P[]) => {
    const h: P[] = [];
    for (const p of list) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    return h.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** Keeps the frames of the clickable things on them, without asking for any extra drawing. */
export default function SignTracker() {
  const get = useThree((s) => s.get);
  const place = useCallback(() => {
    const { camera, size } = get();
    const now = performance.now();
    for (const sign of getSigns()) {
      const parts = signParts.get(sign.id);
      if (!parts?.frame || parts.until < now) continue;
      const points: P[] = [];
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? 0.5 : -0.5);
        v.set(v.x * sign.size[0], v.y * sign.size[1], v.z * sign.size[2]);
        v.applyMatrix4(sign.at.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        if (v.z > -camera.near) break;
        v.applyMatrix4(camera.projectionMatrix);
        points.push([((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height]);
      }
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const seen = points.length === 8 && right > 0 && left < size.width && bottom > 0 && top < size.height;
      parts.frame.style.visibility = seen ? "" : "hidden";
      if (parts.button) parts.button.dataset.seen = String(seen);
      if (!seen) continue;
      parts.frame.setAttribute("d", `M${outline(points).map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}Z`);
    }
  }, [get]);
  useEffect(() => {
    signTracker.place = place;
    place();
    return () => {
      signTracker.place = () => {};
    };
  }, [place]);
  useFrame(place);
  return null;
}
