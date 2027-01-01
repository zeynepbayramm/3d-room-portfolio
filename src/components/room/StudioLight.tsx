"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LIGHT } from "@/config/render";

/** a glowing panel: shape, colour, strength, and where it stands and looks */
type Panel = { geometry: THREE.BufferGeometry; color: string; intensity: number; position: [number, number, number]; scale: [number, number, number]; faceUp?: boolean };
const panels = (): Panel[] => [
  { geometry: new THREE.PlaneGeometry(1, 1), color: LIGHT.window.color, intensity: 5, position: [-5, 1, 1], scale: [4, 4, 1] },
  { geometry: new THREE.PlaneGeometry(1, 1), color: LIGHT.sky.top, intensity: 1.6, position: [0, 5, 0], scale: [8, 8, 1], faceUp: true },
  { geometry: new THREE.RingGeometry(0, 0.5, 64), color: LIGHT.lamp.color, intensity: 3, position: [4, 0.5, -3], scale: [1.2, 1.2, 1.2] },
];

/**
 * The white studio that shiny things reflect. Its shaders are compiled in the background before they are used;
 * drei's <Environment> uses them at once, and the page stands still until the graphics driver is done.
 */
export default function StudioLight({ onReady }: { onReady?: () => void }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    let alive = true;
    const { gl, scene } = get();
    const trash: { dispose: () => void }[] = [];
    let light: THREE.WebGLCubeRenderTarget | null = null;

    const compile = (o: THREE.Object3D, eye: THREE.Camera, target: THREE.WebGLRenderTarget) => {
      gl.setRenderTarget(target);
      const done = gl.compileAsync(o, eye);
      gl.setRenderTarget(null);
      return done;
    };

    const run = async () => {
      const studio = new THREE.Scene();
      studio.background = new THREE.Color("#d9d6d1");
      for (const { geometry, color, intensity, position, scale, faceUp } of panels()) {
        const material = new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide });
        material.color.multiplyScalar(intensity);
        const panel = new THREE.Mesh(geometry, material);
        panel.position.set(...position);
        panel.scale.set(...scale);
        if (faceUp) panel.rotation.x = Math.PI / 2;
        else panel.lookAt(0, 0, 0);
        studio.add(panel);
        trash.push(geometry, material);
      }
      const cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
      const eye = new THREE.CubeCamera(0.1, 1000, cube);
      trash.push(cube);
      await compile(studio, eye.children[0] as THREE.Camera, cube);
      if (!alive) return;
      const { autoClear } = gl;
      gl.autoClear = true;
      eye.update(gl, studio);
      gl.autoClear = autoClear;

      // a dry run hands over the blur shaders, so that they too can compile in the background
      const blur = new THREE.PMREMGenerator(gl);
      trash.push(blur);
      const inner = blur as unknown as { _renderCube?: (target: unknown, lod: number, material: THREE.Material) => void };
      if (inner._renderCube) {
        const shaders = new Set<THREE.Material>();
        inner._renderCube = (_target, _lod, material) => void shaders.add(material);
        light = blur.fromCubemap(cube.texture);
        delete inner._renderCube;
        const box = new THREE.BoxGeometry(5, 5, 5);
        trash.push(box);
        await Promise.all([...shaders].map((m) => compile(new THREE.Mesh(box, m), eye.children[0] as THREE.Camera, light!)));
        if (!alive) return;
      }
      light = blur.fromCubemap(cube.texture, light);
      scene.environment = light.texture;
    };

    run()
      .catch((e) => console.warn("The studio light is missing:", e))
      .then(() => {
        trash.forEach((t) => t.dispose());
        if (alive) onReady?.();
      });
    return () => {
      alive = false;
      scene.environment = null;
      light?.dispose();
    };
    // once: the panels never change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
