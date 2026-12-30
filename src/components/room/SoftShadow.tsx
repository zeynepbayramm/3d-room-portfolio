"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";

type Line = { points: [number, number][]; width: number; blur: number; alpha: number };

const PX = 256;

/**
 * Painted contact shadow for things too thin for the room's shadow map. Lies in the local xy plane;
 * lines are in metres, x to the right and y up, on a square of `size` metres.
 */
export default function SoftShadow({ size, lines, ...props }: { size: number; lines: Line[] } & ThreeElements["mesh"]) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = PX;
    const c = canvas.getContext("2d")!;
    const k = PX / size;
    // the lines themselves are drawn off the canvas, only their blurred shadow lands on it
    c.lineCap = c.lineJoin = "round";
    c.shadowOffsetX = PX * 2;
    for (const { points, width, blur, alpha } of lines) {
      c.shadowBlur = blur * k * 2;
      c.shadowColor = `rgba(58, 40, 34, ${alpha})`;
      c.lineWidth = width * k;
      c.beginPath();
      points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](PX / 2 + x * k - PX * 2, PX / 2 - y * k));
      c.stroke();
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [size, lines]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh {...props}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}
