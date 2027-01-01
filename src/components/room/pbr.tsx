"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { usePictures } from "@/lib/pictures";

export type PBRId = "wood_floor" | "oak_veneer_01" | "white_plaster_02" | "wool_boucle" | "knitted_fleece" | "cotton_jersey" | "curly_teddy_natural" | "laminate_floor_02";

const KINDS = { map: "Diffuse", normalMap: "nor_gl", roughnessMap: "Rough", aoMap: "AO" } as const;
type Kind = keyof typeof KINDS;

/** WebP copies, generated from assets-src/ with `npm run assets`. The colour map is only downloaded when it is used. */
const kindsOf = (colorMap: boolean) => (Object.keys(KINDS) as Kind[]).filter((k) => colorMap || k !== "map");
export const pbrFiles = (id: PBRId, colorMap = true) => kindsOf(colorMap).map((k) => `/textures/${id}/${KINDS[k]}.webp`);

/**
 * Loads a Poly Haven (CC0) PBR set and returns props for <meshStandardMaterial/>.
 * `size` = real-world meters covered by one texture tile (geometry UVs are in meters
 * for shapes/planes → repeat = 1/size). Textures are cloned so every call can have its own repeat.
 */
export function usePBR(id: PBRId, size = 1, rotation = 0, colorMap = true) {
  const maps = usePictures(pbrFiles(id, colorMap));
  return useMemo(() => {
    const out: Record<string, THREE.Texture> = {};
    kindsOf(colorMap).forEach((k, i) => {
      const c = maps[i].clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(1 / size, 1 / size);
      c.rotation = rotation;
      c.anisotropy = 8;
      c.colorSpace = k === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      c.needsUpdate = true;
      out[k] = c;
    });
    return out;
  }, [maps, colorMap, size, rotation]);
}
