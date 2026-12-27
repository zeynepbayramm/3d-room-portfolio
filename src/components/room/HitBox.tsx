"use client";

import { useEffect, useRef } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import type { Mesh } from "three";
import { dropSign, hoverSign, putSign, signUsed } from "@/lib/signs";

const DRAG = 5; // px: a click that moved further was a drag

type Props = {
  /** unique in the room */
  id: string;
  /** what a click does, in two or three words, for screen readers */
  name: string;
  size: [number, number, number];
  position?: [number, number, number];
  /** another HitBox already offers the same action to the keyboard */
  repeat?: boolean;
  /** shows its frame by itself a few times at the start */
  hint?: boolean;
  onPress: () => void;
};

/** Invisible click area for something that reacts on the spot; the camera stays where it is. */
export default function HitBox({ id, name, size, position, repeat, hint, onPress }: Props) {
  const el = useThree((s) => s.gl.domElement);
  const mesh = useRef<Mesh>(null);
  const press = useRef(onPress);
  const [w, h, d] = size;
  useEffect(() => {
    press.current = onPress;
  });
  useEffect(() => {
    putSign({ id, name, at: mesh.current!, size: [w, h, d], press: () => press.current(), repeat, hint });
  }, [id, name, w, h, d, repeat, hint]);
  useEffect(() => () => dropSign(id), [id]);

  const hover = (on: boolean) => (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType !== "mouse") return;
    e.stopPropagation();
    hoverSign(id, on);
    if (!e.buttons) el.style.cursor = on ? "pointer" : "grab";
  };
  return (
    <mesh
      ref={mesh}
      position={position}
      visible={false}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > DRAG) return;
        signUsed();
        onPress();
      }}
      onPointerOver={hover(true)}
      onPointerOut={hover(false)}
    >
      <boxGeometry args={size} />
    </mesh>
  );
}
