"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { LIGHT, NIGHT, TIERS, type Quality } from "@/config/render";
import { WINDOW } from "@/config/room";
import { stepNight, useNightMix } from "@/lib/dayNight";

const winZ = (WINDOW.zMin + WINDOW.zMax) / 2;

const pair = (day: string, night: string) => [new THREE.Color(day), new THREE.Color(night)] as const;
const TINT = {
  sun: pair(LIGHT.sun.color, NIGHT.sun.color),
  window: pair(LIGHT.window.color, NIGHT.window.color),
  top: pair(LIGHT.sky.top, NIGHT.sky.top),
  ground: pair(LIGHT.sky.ground, NIGHT.sky.ground),
  room: pair(LIGHT.room.color, NIGHT.room.color),
};

/** Daylight from the window, a soft ceiling lantern and a white studio environment for reflections. */
export default function Lighting({ quality }: { quality: Quality }) {
  const t = TIERS[quality];
  const scene = useThree((s) => s.scene);
  const sky = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const opening = useRef<THREE.SpotLight>(null);
  const room = useRef<THREE.PointLight>(null);
  // the lights only change strength and colour, so shadows and shaders stay as they are
  useNightMix((k) => {
    const set = (l: THREE.Light | null, day: number, night: number, [a, b]: readonly [THREE.Color, THREE.Color]) => {
      if (!l) return;
      l.intensity = THREE.MathUtils.lerp(day, night, k);
      l.color.lerpColors(a, b, k);
    };
    set(sun.current, LIGHT.sun.intensity, NIGHT.sun.intensity, TINT.sun);
    set(opening.current, LIGHT.window.intensity, NIGHT.window.intensity, TINT.window);
    set(room.current, LIGHT.room.intensity, NIGHT.room.intensity, TINT.room);
    set(sky.current, LIGHT.sky.intensity, NIGHT.sky.intensity, TINT.top);
    sky.current?.groundColor.lerpColors(TINT.ground[0], TINT.ground[1], k);
    scene.environmentIntensity = THREE.MathUtils.lerp(LIGHT.environment, NIGHT.environment, k);
  });
  useFrame((_, delta) => stepNight(delta), -1);
  return (
    <>
      <hemisphereLight ref={sky} args={[LIGHT.sky.top, LIGHT.sky.ground, LIGHT.sky.intensity]} />
      {/* sun through the window: the walls cast, so light only enters by the opening */}
      <directionalLight
        ref={sun}
        position={[-4.6, 4.3, winZ + 1.5]}
        target-position={[0, 0.2, winZ - 0.5]}
        color={LIGHT.sun.color}
        intensity={LIGHT.sun.intensity}
        castShadow
        shadow-mapSize={[t.sunShadow, t.sunShadow]}
        shadow-camera-left={-4.2}
        shadow-camera-right={4.2}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={7}
      />
      {/* sky light spreading in from the opening */}
      <spotLight ref={opening} position={[-2.5, 2.1, winZ]} target-position={[1.4, 0.6, -0.5]} color={LIGHT.window.color} intensity={LIGHT.window.intensity} angle={1.15} penumbra={1} distance={9} decay={2} />
      <pointLight
        ref={room}
        position={[0.3, 2.0, 0.1]}
        color={LIGHT.room.color}
        intensity={LIGHT.room.intensity}
        distance={9}
        decay={2}
        castShadow={t.roomShadow > 0}
        shadow-mapSize={[t.roomShadow || 256, t.roomShadow || 256]}
        shadow-bias={-0.002}
        shadow-normalBias={0.02}
        shadow-radius={9}
      />
      <Environment resolution={128} frames={1} environmentIntensity={LIGHT.environment}>
        <color attach="background" args={["#d9d6d1"]} />
        <Lightformer form="rect" intensity={5} color={LIGHT.window.color} position={[-5, 1, 1]} scale={[4, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} color={LIGHT.sky.top} position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 8, 1]} />
        <Lightformer form="circle" intensity={3} color={LIGHT.lamp.color} position={[4, 0.5, -3]} scale={1.2} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}
