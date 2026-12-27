"use client";

import { useEffect } from "react";
import { Object3D } from "three";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { TARGETS } from "@/config/places";
import { setAim } from "@/lib/roomAim";
import { goTo, useRoomFocus } from "@/lib/roomFocus";
import { dropSign, putSign, signUsed } from "@/lib/signs";

const DRAG = 5; // px: a click that moved further was a drag

/** Click areas of the places in the room; components/ClickSigns.tsx draws the frame on them. */
export default function StopTargets() {
  const el = useThree((s) => s.gl.domElement);
  const { place } = useRoomFocus();
  useEffect(() => {
    for (const { id, name, size, center, rotation } of TARGETS) {
      const at = new Object3D();
      at.position.copy(center);
      at.rotation.copy(rotation);
      at.updateMatrixWorld();
      putSign({ id, name, at, size });
    }
    return () => TARGETS.forEach((t) => dropSign(t.id));
  }, []);
  const hover = (id: string | null) => (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType !== "mouse") return;
    e.stopPropagation();
    setAim({ hovered: id });
    if (!e.buttons) el.style.cursor = id ? "pointer" : "grab";
  };
  return (
    <>
      {TARGETS.map((t) => {
        const here = place === t.id;
        const d = t.size[2];
        const flat = d < 0.1;
        // at the object itself the area waits behind the face, so its content gets the clicks
        const z = flat ? (here ? -d / 2 - 0.004 : d / 2) : 0;
        return (
          <group key={t.id} position={t.center} rotation={t.rotation}>
            <mesh
              visible={false}
              position={[0, 0, z]}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                if (here || e.delta > DRAG) return;
                signUsed();
                goTo(t.id);
              }}
              onPointerMove={hover(here ? null : t.id)}
              onPointerOut={hover(null)}
            >
              <boxGeometry args={t.size} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
