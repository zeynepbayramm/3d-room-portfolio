"use client";

import { useId } from "react";
import { toggleNight, useNight } from "@/lib/dayNight";
import HitBox from "./HitBox";

type Props = {
  /** the lamp stays on at night, so only the wall switches speak of the light going off */
  kind: "switch" | "lamp";
  size: [number, number, number];
  position?: [number, number, number];
};

/** Click area that turns day into night and back: the light switches and the bedside lamp. */
export default function LightTouch({ kind, size, position }: Props) {
  const night = useNight();
  const id = `${kind}-${useId()}`;
  const name = kind === "lamp" ? (night ? "Make it day" : "Make it night") : night ? "Turn the light on" : "Turn the light off";
  return <HitBox id={id} name={name} size={size} position={position} repeat={kind === "switch"} hint={kind === "switch"} onPress={toggleNight} />;
}
