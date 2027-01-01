"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import type { EffectComposer } from "postprocessing";
import * as THREE from "three";
import { FINE } from "@/lib/batch";
import { inPortions, rest } from "@/lib/portions";

/** a layer nothing else uses: marks the objects of the current portion */
const PORTION = 30;

/** The materials of all effect passes, also of the passes inside them. */
function effectMaterials(composer: EffectComposer) {
  const found = new Set<THREE.Material>();
  const queue = new Set<unknown>(composer.passes);
  for (const v of queue) {
    if (!v || typeof v !== "object") continue;
    if (v instanceof THREE.ShaderMaterial) {
      if (v.fragmentShader) found.add(v);
    } else if (v instanceof THREE.Mesh) queue.add(v.material);
    else if (v instanceof THREE.Object3D || v instanceof THREE.Texture || v instanceof THREE.RenderTarget || v instanceof THREE.WebGLRenderer || v instanceof Element || ArrayBuffer.isView(v)) continue;
    else for (const inner of v instanceof Map || v instanceof Set ? v.values() : Object.values(v)) queue.add(inner);
    if (queue.size > 5000) break;
  }
  return found;
}

/**
 * Hands the room to the graphics card in small portions while the loader is still showing: shaders first
 * (the browser compiles them side by side in the background), then textures, then each object once.
 * The first real frame would otherwise do all of it at once and freeze the page.
 * Must be put in only when the room stands and is lit: later parts would need other shaders.
 */
export default function Warmup({ composer, onDone }: { composer: React.RefObject<EffectComposer | null> | null; onDone: () => void }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    let alive = true;
    const { gl, scene, camera } = get();
    // shaders differ between drawing to the screen and to the effects' buffer
    const target = composer ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) : null;

    const portions = <T,>(items: Iterable<T>, job: (item: T) => void) => inPortions(items, job, () => alive);
    /** Draws nothing visible: into the small buffer, or into a corner behind the loader. */
    const aside = (to: THREE.WebGLRenderTarget | null, work: () => void) => {
      const view = gl.getViewport(new THREE.Vector4());
      gl.setRenderTarget(to);
      if (!to) gl.setViewport(0, 0, 4, 4);
      work();
      gl.setRenderTarget(null);
      gl.setViewport(view);
    };

    const run = async () => {
      const objects: THREE.Mesh[] = [];
      const lights: THREE.Light[] = [];
      const eye = camera.clone() as THREE.PerspectiveCamera;
      eye.layers.enable(FINE);
      scene.traverseVisible((o) => {
        if ((o as THREE.Light).isLight) lights.push(o as THREE.Light);
        else if ("material" in o && o.layers.test(eye.layers)) objects.push(o as THREE.Mesh);
      });

      // shaders
      const kinds = new Map<string, THREE.Mesh>();
      const textures = new Set<THREE.Texture>();
      for (const o of objects) {
        for (const m of [o.material].flat()) {
          const colors = !!(o as unknown as THREE.InstancedMesh).instanceColor;
          kinds.set([m.uuid, o.receiveShadow, colors, "isInstancedMesh" in o].join(), o);
          for (const v of Object.values(m)) if (v instanceof THREE.Texture && v.image && !("isRenderTargetTexture" in v && v.isRenderTargetTexture)) textures.add(v);
        }
      }
      const ready: Promise<unknown>[] = [];
      await portions(kinds.values(), (o) => aside(target, () => ready.push(gl.compileAsync(o, eye, scene))));
      const passes = composer?.current?.passes ?? [];
      const triangle = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
      const flatEye = new THREE.Camera();
      const empty = new THREE.Scene();
      if (passes.length) {
        const last = passes[passes.length - 1].fullscreenMaterial;
        await portions(effectMaterials(composer!.current!), (m) => aside(m === last ? null : target, () => ready.push(gl.compileAsync(new THREE.Mesh(triangle, m), flatEye, empty))));
      }

      // waited for first: a texture sent while the card is still busy compiling holds up the page
      await Promise.allSettled(ready);
      await portions(textures, (t) => gl.initTexture(t));

      // each object once; the shadow maps come along and are drawn anew, complete, in the first real frame
      eye.layers.set(PORTION);
      for (const l of lights) l.layers.enable(PORTION);
      await portions(objects, (o) => {
        const { mask } = o.layers;
        const { frustumCulled } = o;
        o.layers.set(PORTION);
        o.frustumCulled = false;
        gl.shadowMap.needsUpdate = o.castShadow;
        aside(target, () => gl.render(scene, eye));
        o.layers.mask = mask;
        o.frustumCulled = frustumCulled;
      });
      for (const l of lights) l.layers.disable(PORTION);

      // and everything together, so that the first real frame has only its effects left to set up
      if (!alive) return;
      eye.layers.mask = camera.layers.mask;
      gl.shadowMap.needsUpdate = true;
      await rest();
      aside(target, () => gl.render(scene, eye));
      await rest();
      triangle.dispose();
    };

    run()
      .catch(() => {}) // the first frame then does what is missing
      .then(() => {
        target?.dispose();
        if (alive) onDone();
      });
    return () => {
      alive = false;
    };
    // once, at the start: a later change of tier compiles on the fly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
