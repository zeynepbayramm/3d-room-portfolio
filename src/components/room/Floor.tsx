"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { FLOOR_TINT } from "@/config/palette";
import { TIERS, type Quality } from "@/config/render";
import { ROOM } from "@/config/room";
import { patchSurface, withSurface, type Surface } from "@/lib/surface";
import { usePBR } from "./pbr";

/** keeps its own mesh: the reflection is drawn from its position */
const LIVE = { live: true };
const SURFACE: Surface = { scale: [1.3, 1, 0.5], tone: 0.24, rough: 0.28 };

/**
 * Pale oak boards. The high tier adds a blurred planar reflection (satin varnish);
 * the low tier falls back to the shared environment reflection only.
 */
export default function Floor({ quality }: { quality: Quality }) {
  const maps = usePBR("laminate_floor_02", 1.5, Math.PI / 2);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(ROOM.width, ROOM.depth);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ROOM.width, uv.getY(i) * ROOM.depth); // metres
    return g;
  }, []);
  const normalScale = useMemo(() => new THREE.Vector2(0.7, 0.7), []);
  const plain = useMemo(() => withSurface(new THREE.MeshStandardMaterial({ ...maps, color: FLOOR_TINT, roughness: 1, aoMapIntensity: 0.5, normalScale }), SURFACE), [maps, normalScale]);
  const ref = useRef<THREE.MeshStandardMaterial>(null);
  const reflective = TIERS[quality].reflections;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const base = Object.getPrototypeOf(m).onBeforeCompile as (s: THREE.WebGLProgramParametersWithUniforms) => void;
    m.onBeforeCompile = (s) => {
      base.call(m, s);
      patchSurface(s, SURFACE);
    };
    // the reflector adds this while compiling; without it here, the second compile would not find the first one
    m.defines = { ...m.defines, USE_UV: "" };
    m.customProgramCacheKey = () => "floor-reflector";
    m.needsUpdate = true;
  }, [reflective]);
  return (
    <mesh geometry={geo} userData={LIVE} rotation={[-Math.PI / 2, 0, 0]} receiveShadow {...(reflective ? {} : { material: plain })}>
      {reflective && (
        <MeshReflectorMaterial
          ref={ref as never}
          {...maps}
          color={FLOOR_TINT}
          roughness={1}
          aoMapIntensity={0.5}
          normalScale={normalScale}
          mirror={0}
          resolution={384}
          blur={[260, 120]}
          mixBlur={1}
          mixStrength={0.35}
          mixContrast={1}
          depthScale={0.6}
          minDepthThreshold={0.2}
          maxDepthThreshold={1.2}
        />
      )}
    </mesh>
  );
}
