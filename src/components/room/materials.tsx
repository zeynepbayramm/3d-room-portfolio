"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { C, OAK_TINT } from "@/config/palette";
import { LIGHT, NIGHT } from "@/config/render";
import { useNightMix } from "@/lib/dayNight";
import { shape } from "@/lib/shapes";
import { withSurface } from "@/lib/surface";
import { weaveNormalMap } from "@/lib/weave";
import { usePBR } from "./pbr";

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const n2 = (s: number) => new THREE.Vector2(s, s);

/** Every surface in the room, created once and shared. Roughness: wood 0.6, fabric 1, lacquer 0.4, metal 0.3, glass 0.05. */
function useCreateMaterials() {
  const oak = usePBR("oak_veneer_01", 1);
  const plaster = usePBR("white_plaster_02", 1.6, 0, false);
  const boucle = usePBR("wool_boucle", 0.55, 0, false);
  const fleece = usePBR("knitted_fleece", 1, 0, false);
  const teddy = usePBR("curly_teddy_natural", 1, 0, false);
  const linen = useMemo(() => {
    const normalMap = weaveNormalMap(shape("weave"));
    normalMap.repeat.set(1 / 0.16, 1 / 0.16); // threads about 4 mm apart
    return { normalMap };
  }, []);
  return useMemo(() => {
    const wood = (color: THREE.Color) => withSurface(std({ ...oak, color, roughness: 0.85, aoMapIntensity: 0.6, normalScale: n2(0.75) }), { scale: [2.2, 2.2, 2.2], tone: 0.26, rough: 0.3 });
    const cloth = (maps: Record<string, THREE.Texture>, color: string, normal: number, rim = 0.18) =>
      withSurface(std({ ...maps, color, roughness: maps.roughnessMap ? 1.4 : 0.95, aoMapIntensity: 0.6, normalScale: n2(normal), side: THREE.DoubleSide }), { scale: [6, 6, 6], tone: 0.1, rim, rimPower: 2.5 });
    const wall = (color: string) => withSurface(std({ ...plaster, color, roughness: 0.95, aoMapIntensity: 0.2, normalScale: n2(0.32), shadowSide: THREE.DoubleSide }), { scale: [1.1, 1.1, 1.1], tone: 0.06, rough: 0.12 });
    return {
      wall: wall(C.wall),
      wallBlush: wall(C.wallBlush),
      oak: wood(OAK_TINT.oak),
      light: wood(OAK_TINT.light),
      white: withSurface(std({ color: C.lacquer, roughness: 0.42 }), { scale: [5, 5, 5], rough: 0.14 }),
      trim: std({ color: C.trim, roughness: 0.5 }),
      boucle: cloth(boucle, "#f3ede6", 2),
      boucleBlush: cloth(boucle, "#efd0ca", 2),
      duvet: cloth(linen, C.cotton, 0.9),
      linen: cloth(linen, C.linen, 0.9),
      sage: cloth(linen, C.sage, 0.9),
      sky: cloth(linen, C.sky, 0.9),
      snow: cloth(linen, C.snow, 0.9),
      petal: cloth(linen, C.petal, 0.9),
      blush: cloth(linen, C.blush, 0.9),
      rose: cloth(linen, C.rose, 0.9),
      lilac: cloth(linen, C.lilac, 0.9),
      sherpa: cloth(teddy, "#faf6ee", 1),
      knit: cloth(fleece, "#eec3be", 1.1),
      bear: cloth(teddy, "#c39d76", 0.9),
      bearLight: cloth(teddy, "#e2ccae", 0.9),
      ceramic: withSurface(std({ color: C.ceramic, roughness: 0.32 }), { scale: [14, 14, 14], tone: 0.04, rough: 0.12 }),
      brass: std({ color: C.brass, metalness: 0.85, roughness: 0.3 }),
      steel: std({ color: C.steel, metalness: 0.8, roughness: 0.35 }),
      // honey tortoiseshell: polished, with cloudy patches a few millimetres wide
      tortoise: withSurface(std({ color: "#5a3521", roughness: 0.15 }), { scale: [150, 150, 150], tone: 2.7, rough: 0.08, rim: 0.35, rimPower: 2.2 }),
      // spectacle lenses: clear in front, catching the window when seen from the side
      lens: withSurface(std({ color: "#eef4f5", roughness: 0.05, envMapIntensity: 2.5, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true }), { edgeOpacity: 0.55, rimPower: 1.6 }),
      // headphones: soft-touch shell and knitted ear cushions
      shell: withSurface(std({ color: "#ece4da", roughness: 0.46 }), { scale: [30, 30, 30], tone: 0.03, rough: 0.12, rim: 0.12, rimPower: 3 }),
      cushion: cloth(linen, "#b9a594", 1.1, 0.3),
      // phone: satin metal frame and stand, polished glass front, frosted glass back
      satin: std({ color: "#d3cac1", metalness: 0.85, roughness: 0.34 }),
      black: std({ color: "#0b0b0c", roughness: 0.12 }),
      frost: withSurface(std({ color: "#dcbdb8", roughness: 0.38 }), { scale: [40, 40, 40], tone: 0.03, rough: 0.1, rim: 0.3, rimPower: 2.6 }),
      plastic: std({ color: "#f1f1f0", roughness: 0.42 }),
      grey: std({ color: "#c6c7c7", roughness: 0.5 }),
      ink: std({ color: C.ink, roughness: 0.6 }),
      soil: std({ color: C.soil, roughness: 1 }),
      wax: std({ color: "#fffaf0", roughness: 0.7, emissive: "#ffe9cf", emissiveIntensity: 0.12 }),
      rope: std({ color: "#efe9dc", roughness: 1 }),
      glass: withSurface(std({ color: "#f4fafa", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true }), { edgeOpacity: 0.6, rimPower: 2.2 }),
      shade: std({ color: "#ffffff", emissive: LIGHT.lamp.color, emissiveIntensity: LIGHT.lamp.glow, roughness: 0.9, side: THREE.DoubleSide }),
    };
  }, [oak, plaster, boucle, fleece, teddy, linen]);
}

export type RoomMaterials = ReturnType<typeof useCreateMaterials>;
export type MatName = keyof RoomMaterials;
const Ctx = createContext<RoomMaterials | null>(null);

export function MaterialsProvider({ children }: { children: ReactNode }) {
  const mats = useCreateMaterials();
  useNightMix((k) => {
    mats.shade.emissiveIntensity = THREE.MathUtils.lerp(LIGHT.lamp.glow, NIGHT.lamp.glow, k);
  });
  return <Ctx.Provider value={mats}>{children}</Ctx.Provider>;
}

export function useMats() {
  const m = useContext(Ctx);
  if (!m) throw new Error("useMats must be used inside <MaterialsProvider>");
  return m;
}

/** `<Mat m="oak" />` as a child of a mesh attaches the shared material. */
export function Mat({ m }: { m: MatName }) {
  return <primitive object={useMats()[m]} attach="material" />;
}
