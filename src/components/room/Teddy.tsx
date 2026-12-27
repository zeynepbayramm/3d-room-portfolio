"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ginghamTexture } from "@/lib/canvasTextures";
import { withSurface } from "@/lib/surface";
import { keepDrawing, lessMotion } from "@/lib/activity";
import { bowLoop, bowTail, inMetres, SHOULDER, teddyBear, type Pelt } from "@/lib/teddy";
import HitBox from "./HitBox";
import { Mat } from "./materials";

/** its fur is too fine for the blurred floor reflection */
const FINE = { fine: true };
const LIVE = { live: true };

/** seconds for one greeting: arm up, three waves, arm down */
const WAVE = 2.9;
/** metres at which the coat starts to thin out and is thinnest, and the share that is left */
const [NEAR, FAR, THIN] = [2.3, 3.4, 0.5];
const at = new THREE.Vector3();
const smooth = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

function Fur({ pelt, tuft, material }: { pelt: Pelt; tuft: THREE.BufferGeometry; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    pelt.matrices.forEach((x, i) => mesh.setMatrixAt(i, x));
    pelt.colors.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [pelt]);
  // from across the room the curls are smaller than a pixel: a thinner coat looks the same
  useFrame(({ camera }) => {
    const mesh = ref.current!;
    const away = camera.position.distanceTo(at.setFromMatrixPosition(mesh.matrixWorld));
    mesh.count = Math.round(pelt.matrices.length * THREE.MathUtils.mapLinear(THREE.MathUtils.clamp(away, NEAR, FAR), NEAR, FAR, 1, THIN));
  });
  return <instancedMesh ref={ref} args={[tuft, material, pelt.matrices.length]} receiveShadow />;
}

/** Curly caramel teddy with a gingham bow, sitting with its legs out. Origin = seat, faces +z, about 0.48 m tall. Waves when clicked. */
export default function Teddy({ position, rotation = [0, 0, 0], scale = 1 }: { position: [number, number, number]; rotation?: [number, number, number]; scale?: number }) {
  const arm = useRef<THREE.Group>(null);
  /** seconds into the greeting; null = at rest */
  const greeting = useRef<number | null>(null);
  const bear = useMemo(() => teddyBear(), []);
  const bow = useMemo(() => ({ loops: [bowLoop(-1), bowLoop(1)], tails: [bowTail(-1), bowTail(1, 0.03, 0.074)], knot: inMetres(new THREE.SphereGeometry(1, 18, 14), 0.075, 0.036), band: inMetres(new THREE.TorusGeometry(0.102, 0.009, 8, 48), 0.64, 0.056) }), []);
  const m = useMemo(() => {
    const map = ginghamTexture().clone();
    map.repeat.set(1 / 0.016, 1 / 0.016);
    map.needsUpdate = true;
    return {
      curls: withSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { scale: [9, 9, 9], tone: 0.14, rim: 0.35, rimPower: 2.2 }),
      ribbon: new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide }),
      eye: new THREE.MeshStandardMaterial({ color: "#20130d", roughness: 0.12 }),
      nose: new THREE.MeshStandardMaterial({ color: "#4a2d20", roughness: 0.55 }),
    };
  }, []);
  const greet = () => {
    greeting.current ??= 0;
    keepDrawing(WAVE * 1000 + 500);
  };
  useFrame((_, delta) => {
    if (greeting.current === null) return;
    const t = (greeting.current += Math.min(delta, 0.1));
    const up = smooth(0, 0.6, t) * (1 - smooth(WAVE - 0.7, WAVE, t));
    // three waves that swell and die away; with reduced motion the paw is only raised
    const sway = lessMotion() ? 0 : Math.sin((t - 0.5) * Math.PI * 3.2) * smooth(0.45, 0.75, t) * (1 - smooth(1.95, 2.4, t));
    arm.current!.rotation.z = up * 2.0 + sway * 0.3;
    keepDrawing(300);
    if (t < WAVE) return;
    arm.current!.rotation.z = 0;
    greeting.current = null;
  });
  const body = (b: (typeof bear.bodies)[number], i: number) => (
    <mesh key={i} geometry={b.geometry} castShadow={!b.arm} receiveShadow>
      <Mat m={b.fur === "pale" ? "bearLight" : "bear"} />
    </mesh>
  );
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <HitBox id="teddy" name="Say hello to the teddy bear" size={[0.36, 0.5, 0.34]} position={[0, 0.25, 0.08]} onPress={greet} />
      <group userData={FINE}>
      {bear.bodies.filter((b) => !b.arm).map(body)}
      <Fur pelt={bear.fur.still} tuft={bear.tuft} material={m.curls} />
      <group ref={arm} position={SHOULDER} userData={LIVE}>
        <group position={[-SHOULDER.x, -SHOULDER.y, -SHOULDER.z]}>
          {bear.bodies.filter((b) => b.arm).map(body)}
          <Fur pelt={bear.fur.arm} tuft={bear.tuft} material={m.curls} />
        </group>
      </group>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.eye} position={[s * 0.043, 0.364, 0.112]} castShadow>
          <sphereGeometry args={[0.0095, 18, 14]} />
        </mesh>
      ))}
      <mesh material={m.nose} position={[0, 0.338, 0.148]} rotation={[-0.35, 0, 0]} scale={[0.0185, 0.0125, 0.01]}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
      <mesh material={m.nose} position={[0, 0.318, 0.1515]} scale={[0.6, 1, 0.8]}>
        <capsuleGeometry args={[0.0026, 0.02, 4, 8]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.nose} position={[s * 0.008, 0.3085, 0.1495]} rotation={[0, 0, s * -1.05]}>
          <capsuleGeometry args={[0.0022, 0.015, 4, 8]} />
        </mesh>
      ))}
      {/* ribbon round the neck, bow a little off centre */}
      <mesh material={m.ribbon} position={[0, 0.262, 0.01]} rotation={[Math.PI / 2 + 0.16, 0, 0]} scale={[1, 0.94, 1.5]} geometry={bow.band} />
      <group position={[0.012, 0.25, 0.121]} rotation={[-0.1, 0.08, -0.12]}>
        {bow.loops.map((g, i) => (
          <mesh key={`l${i}`} geometry={g} material={m.ribbon} rotation={[0, 0, (i ? 1 : -1) * 0.12]} castShadow receiveShadow />
        ))}
        {bow.tails.map((g, i) => (
          <mesh key={`t${i}`} geometry={g} material={m.ribbon} position={[0, -0.004, 0]} castShadow receiveShadow />
        ))}
        <mesh material={m.ribbon} position={[0, 0, 0.008]} scale={[0.012, 0.0135, 0.01]} geometry={bow.knot} castShadow />
      </group>
      </group>
    </group>
  );
}
