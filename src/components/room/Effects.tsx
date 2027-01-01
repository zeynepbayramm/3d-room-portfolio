"use client";

import { EffectComposer, N8AO, Bloom, Vignette, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode, type EffectComposer as Composer } from "postprocessing";
import { useState, type Ref } from "react";
import { FX } from "@/config/render";
import MotionBlur from "./MotionBlur";

/** Screen effects of the high-quality tier. Order matters: contact shadows → motion blur → glow → vignette → ACES. */
export default function Effects({ ref }: { ref?: Ref<Composer> }) {
  /** `?blur=0` leaves the motion blur out, to compare speed. */
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(window.location.search).get("blur") === "0");
  return (
    <EffectComposer ref={ref} multisampling={FX.multisampling}>
      <N8AO {...FX.ao} quality="medium" halfRes depthAwareUpsampling />
      {still ? <></> : <MotionBlur />}
      <Bloom {...FX.bloom} mipmapBlur />
      <Vignette eskil={false} {...FX.vignette} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
