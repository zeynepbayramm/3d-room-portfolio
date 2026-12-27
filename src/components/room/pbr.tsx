"use client";

import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

export type PBRId = "wood_floor" | "oak_veneer_01" | "white_plaster_02" | "wool_boucle" | "knitted_fleece" | "cotton_jersey" | "curly_teddy_natural" | "laminate_floor_02";

/**
 * Loads a Poly Haven (CC0) PBR set and returns props for <meshStandardMaterial/>.
 * `size` = real-world meters covered by one texture tile (geometry UVs are in meters
 * for shapes/planes → repeat = 1/size). Textures are cloned so every call can have its own repeat.
 */
export function usePBR(id: PBRId, size = 1, rotation = 0, colorMap = true) {
  const base = `/textures/${id}`;
  // WebP copies are generated from assets-src/ with `npm run assets`.
  // The colour map is only downloaded when it is actually used.
  const maps = useTexture({
    ...(colorMap ? { map: `${base}/Diffuse.webp` } : {}),
    normalMap: `${base}/nor_gl.webp`,
    roughnessMap: `${base}/Rough.webp`,
    aoMap: `${base}/AO.webp`,
  } as Record<string, string>);
  return useMemo(() => {
    const out: Record<string, THREE.Texture> = {};
    for (const [k, t] of Object.entries(maps)) {
      const c = (t as THREE.Texture).clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(1 / size, 1 / size);
      c.rotation = rotation;
      c.anisotropy = 8;
      c.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      c.needsUpdate = true;
      out[k] = c;
    }
    return out;
  }, [maps, size, rotation]);
}
