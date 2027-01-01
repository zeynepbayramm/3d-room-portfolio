"use client";

import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import type { EffectComposer } from "postprocessing";
import * as THREE from "three";
import { EASE_OFF, TIERS, TONE, pickQuality, type Quality } from "@/config/render";
import { leaveStop } from "@/lib/roomFocus";
import ClickSigns from "./ClickSigns";
import Desktop from "./mac/Desktop";
import ScreenLink from "./mac/ScreenLink";
import NoteDialog from "./NoteDialog";
import MeetingNote from "./MeetingNote";
import RoomMenu from "./RoomMenu";
import Effects from "./room/Effects";
import Scene from "./room/Scene";
import CameraRig from "./room/CameraRig";
import HoverCheck from "./room/HoverCheck";
import SignTracker from "./room/SignTracker";
import Warmup from "./room/Warmup";
import { preloadRoom } from "./room/preload";
import FramePacer from "./room/FramePacer";

preloadRoom();

/** Tells the opening screen how much has arrived. Its own component, so that a new number does not redraw the room. */
function ProgressReport({ onProgress }: { onProgress: (progress: number) => void }) {
  const { progress } = useProgress();
  useEffect(() => onProgress(progress), [progress, onProgress]);
  return null;
}

/** With screen effects the last effect applies ACES; the renderer must not apply it a second time. */
const rendererTone = (effects: boolean) => (effects ? THREE.NoToneMapping : TONE.mapping);

/** The effects put back the old setting when they leave, so it is set again after a change of tier. */
function RendererTone({ effects }: { effects: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMapping = rendererTone(effects);
  }, [gl, effects]);
  return null;
}

/**
 * The furniture stands still, so the shadow maps are drawn in the first frame and then kept.
 * They must be asked for in a frame, never with autoUpdate: the ambient occlusion draws the
 * scene again with most objects hidden, and would leave maps without any shadows behind.
 */
function FreezeShadows({ quality }: { quality: Quality }) {
  const gl = useThree((s) => s.gl);
  const n = useRef(0);
  useLayoutEffect(() => {
    n.current = 0;
    gl.shadowMap.autoUpdate = false;
  }, [gl, quality]);
  useFrame(() => {
    if (n.current++ === 0) gl.shadowMap.needsUpdate = true;
  });
  return null;
}

type Props = {
  onProgress: (progress: number) => void;
  /** the first pictures are on the screen, so the opening screen can go */
  onPainted: () => void;
};

export default function RoomExperience({ onProgress, onPainted }: Props) {
  const [quality, setQuality] = useState<Quality>(pickQuality);
  /** the reflections of the room are ready, and all furniture stands */
  const [lit, setLit] = useState(false);
  const [built, setBuilt] = useState(false);
  const onLit = useCallback(() => setLit(true), []);
  const onBuilt = useCallback(() => setBuilt(true), []);
  /** the scene may be drawn */
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useCallback(() => setCompiled(true), []);
  const composer = useRef<EffectComposer>(null);
  const tier = TIERS[quality];
  const onUnusable = useCallback(() => {
    if (!new URLSearchParams(window.location.search).has("q")) setQuality("low");
  }, []);

  return (
    <div className="absolute inset-0">
      <Canvas
        onPointerMissed={leaveStop}
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={tier.dpr}
        frameloop={compiled ? "always" : "never"}
        camera={{ fov: 62, near: 0.05, far: 30, position: [1.7, 1.6, 2.5] }}
        gl={{ antialias: !tier.effects, powerPreference: "high-performance", toneMapping: rendererTone(tier.effects), toneMappingExposure: TONE.exposure }}
        onCreated={({ gl, scene }) => {
          // reading compile logs makes the browser wait for each shader
          gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
          // three.js asks this once; later, with work waiting on the graphics card, the page would stand still for the answer
          gl.capabilities.getMaxAnisotropy();
          scene.background = new THREE.Color("#f6f4f0");
        }}
      >
        <Suspense fallback={null}>
          <Scene quality={quality} onLit={onLit} onBuilt={onBuilt} />
          <FreezeShadows quality={quality} />
          {lit && built && <Warmup composer={tier.effects ? composer : null} onDone={onCompiled} />}
          {compiled && <FramePacer onPainted={onPainted} onUnusable={onUnusable} />}
        </Suspense>
        <CameraRig />
        <HoverCheck />
        <SignTracker />
        <ScreenLink />
        {tier.effects && <Effects ref={composer} />}
        <RendererTone effects={tier.effects} />
      </Canvas>

      <ProgressReport onProgress={onProgress} />

      <ClickSigns />
      <Desktop />
      <MeetingNote />
      <RoomMenu />
      <NoteDialog />
    </div>
  );
}
