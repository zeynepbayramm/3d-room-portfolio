"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useNightMix } from "@/lib/dayNight";

const DAY = new THREE.Color("#d6d2cb");
const NIGHT = new THREE.Color().setScalar(1.5);

/** Printed paper: toned down in the bright day so text keeps its contrast, lifted at night so it stays readable. */
export default function PaperMaterial({ map, day = DAY, cutout = false }: { map: THREE.Texture; day?: THREE.Color; cutout?: boolean }) {
  const ref = useRef<THREE.MeshLambertMaterial>(null);
  useNightMix((k) => void ref.current!.color.lerpColors(day, NIGHT, k));
  return <meshLambertMaterial ref={ref} map={map} {...(cutout ? { transparent: true, alphaTest: 0.4 } : {})} />;
}
