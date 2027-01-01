"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { usePictures } from "@/lib/pictures";
import { Mat } from "./materials";
import { shape } from "@/lib/shapes";
import { PLANTS, type PlantName } from "@/lib/shapes/recipes";

export const LEAF_FILES = ["/textures/vine_leaf/leaves.webp", "/textures/vine_leaf/leaves_nor_gl.webp"];

type Props = {
  plant: PlantName;
  position: [number, number, number];
  rotationY?: number;
  potH?: number;
  /** hang the pot on cords reaching this height above its base */
  cord?: number;
};

/**
 * Hanging plant with leaves cut from the same scanned plant as the realistic potted ones.
 * Origin = underside of the pot, front = +z. Two draw calls for all the greenery.
 */
export default function TrailingPlant({ position, rotationY = 0, plant: name, potH = 0.12, cord }: Props) {
  const [map, normalMap] = usePictures(LEAF_FILES);
  const mat = useMemo(() => {
    // one picture for all plants, set up by the first
    if (map.colorSpace !== THREE.SRGBColorSpace) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      map.needsUpdate = true;
    }
    return new THREE.MeshStandardMaterial({ map, normalMap, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, roughness: 0.5, normalScale: new THREE.Vector2(0.8, 0.8) });
  }, [map, normalMap]);
  const plant = shape(name);
  const pot = PLANTS[name].rim;
  const potGeo = useMemo(() => {
    const r = pot;
    const pts = [[0, 0], [r * 0.66, 0], [r * 0.74, 0.006], [r * 0.93, potH * 0.7], [r, potH - 0.006], [r - 0.002, potH], [r - 0.008, potH], [r * 0.9, potH - 0.018], [0, potH - 0.018]];
    return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  }, [pot, potH]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh geometry={potGeo} castShadow receiveShadow>
        <Mat m="ceramic" />
      </mesh>
      <mesh position={[0, potH - 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[pot * 0.9, 28]} />
        <Mat m="soil" />
      </mesh>
      <group position={[0, potH - 0.004, 0]}>
        <mesh geometry={plant.leaves} material={mat} castShadow receiveShadow />
        <mesh geometry={plant.stems} castShadow>
          <meshStandardMaterial color="#7f9a5a" roughness={0.75} />
        </mesh>
      </group>
      {cord && <Cords pot={pot} potH={potH} top={cord} />}
    </group>
  );
}

function Cords({ pot, potH, top }: { pot: number; potH: number; top: number }) {
  const geo = useMemo(
    () =>
      [0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const r = pot + 0.004;
        return new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.012, 0), new THREE.Vector3(c * r * 0.75, 0.004, s * r * 0.75), new THREE.Vector3(c * r, potH * 0.8, s * r), new THREE.Vector3(c * r * 0.55, (potH + top) / 2, s * r * 0.55), new THREE.Vector3(0, top, 0)]),
          24,
          0.0028,
          6
        );
      }),
    [pot, potH, top]
  );
  return (
    <group>
      {geo.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <Mat m="rope" />
        </mesh>
      ))}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.004, 0.011, 0.08, 10]} />
        <Mat m="rope" />
      </mesh>
      <mesh position={[0, top + 0.004, 0]}>
        <sphereGeometry args={[0.009, 12, 10]} />
        <Mat m="brass" />
      </mesh>
    </group>
  );
}
