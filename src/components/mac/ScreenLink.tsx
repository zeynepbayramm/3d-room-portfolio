"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LAPTOP_SCREEN } from "@/config/laptop";
import { STOPS, stopPose } from "@/config/stops";
import { metricsFor } from "./metrics";
import { getDesktop, link, setDesktop } from "./store";

/** Screen corner (top left) and its edges, in the room. */
const [w, h] = LAPTOP_SCREEN.size;
const place = (x: number, y: number) => new THREE.Vector3(x, y, 0).applyEuler(LAPTOP_SCREEN.rotation);
const ORIGIN = place(-w / 2, h / 2).add(LAPTOP_SCREEN.center);
const RIGHT = place(w, 0);
const DOWN = place(0, -h);

/** Maps desktop pixels to page pixels for a camera: a 3 × 3 projective matrix, column by column. */
function project(camera: THREE.PerspectiveCamera, width: number, height: number, dw: number, dh: number, out: THREE.Matrix3) {
  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const col = (v: THREE.Vector3, k: number, isPoint: number) => {
    const c = new THREE.Vector4(v.x * k, v.y * k, v.z * k, isPoint).applyMatrix4(vp);
    return [((c.x + c.w) / 2) * width, ((c.w - c.y) / 2) * height, c.w];
  };
  return out.fromArray([...col(RIGHT, 1 / dw, 0), ...col(DOWN, 1 / dh, 0), ...col(ORIGIN, 1, 1)]);
}

/** Keeps the live desktop exactly over the laptop's screen. Must sit after the camera's own component. */
export default function ScreenLink() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  const lens = useRef(camera.fov);
  const m = useMemo(() => new THREE.Matrix3(), []);
  const inverse = useMemo(() => new THREE.Matrix3(), []);

  // how wide the screen will look from the close-up decides how much fits on the desktop
  useEffect(() => {
    if (!width || !height) return;
    const pose = stopPose(STOPS.find((s) => s.id === "monitor")!, lens.current, width, height);
    const eye = new THREE.PerspectiveCamera(pose.fov, width / height, 0.01, 10);
    eye.position.copy(pose.position);
    eye.rotation.set(pose.pitch, pose.yaw, 0, "YXZ");
    eye.updateMatrixWorld();
    const p = project(eye, width, height, 1, 1, new THREE.Matrix3());
    const at = (u: number) => new THREE.Vector3(u, 0.5, 1).applyMatrix3(p);
    const [l, r] = [at(0), at(1)];
    const next = metricsFor(Math.round(r.x / r.z - l.x / l.z));
    const old = getDesktop().metrics;
    if (next.w !== old.w || next.compact !== old.compact) setDesktop({ metrics: next });
  }, [width, height]);

  useEffect(() => {
    link.toDesktop = (x, y) => {
      const v = new THREE.Vector3(x, y, 1).applyMatrix3(inverse);
      return [v.x / v.z, v.y / v.z];
    };
  }, [inverse]);

  const last = useRef("");
  useFrame(() => {
    const el = link.el;
    if (!el) return;
    camera.updateMatrixWorld();
    const { metrics } = getDesktop();
    project(camera, width, height, metrics.w, metrics.h, m);
    const e = m.elements;
    const inFront = e[8] > 0.02 && e[8] + e[2] * metrics.w > 0.02 && e[8] + e[5] * metrics.h > 0.02;
    let css = "none";
    if (inFront) {
      const k = 1 / e[8];
      const n = (v: number) => (v * k).toFixed(8);
      css = `matrix3d(${n(e[0])},${n(e[1])},0,${n(e[2])},${n(e[3])},${n(e[4])},0,${n(e[5])},0,0,1,0,${n(e[6])},${n(e[7])},0,1)`;
      inverse.copy(m).invert();
    }
    if (css === last.current && el.style.transform) return;
    last.current = css;
    el.style.transform = css;
    el.style.visibility = inFront ? "" : "hidden";
  });
  return null;
}
