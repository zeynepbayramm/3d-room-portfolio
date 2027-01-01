"use client";

import { use } from "react";
import type { Quality } from "@/config/render";
import { LAYOUT } from "@/config/room";
import { cookShapes } from "@/lib/shapes/kitchen";
import { Bed, Nightstand } from "./Bed";
import { Console, Dresser, FloorPot, Slippers, WallArt } from "./Decor";
import GLBProp from "./GLBProp";
import NoteBoard from "./content/NoteBoard";
import Lighting from "./Lighting";
import { MaterialsProvider } from "./materials";
import Shell from "./Shell";
import StaticRoom from "./StaticRoom";
import { Bookshelf, LowShelf, WallShelves } from "./Shelving";
import { Chair, Desk, Pegboard } from "./Workspace";

export default function Scene({ quality = "high", onLit, onBuilt }: { quality?: Quality; onLit?: () => void; onBuilt?: () => void }) {
  use(cookShapes());
  const { windowPlant, dresser } = LAYOUT;
  return (
    <MaterialsProvider>
      <Lighting quality={quality} onReady={onLit} />
      <StaticRoom onBuilt={onBuilt}>
      <Shell quality={quality} />
      <Bed />
      <Nightstand />
      <Slippers position={[0.12, 0, -0.76]} rotationY={0.35} />
      <Bookshelf />
      <WallShelves />
      <WallArt />
      <Desk />
      <Pegboard />
      <Chair />
      <LowShelf />
      <NoteBoard />
      <Dresser />
      <Console />
      {/* big plants */}
      <GLBProp name="potted_plant_01" height={1.05} position={[windowPlant.x, 0, windowPlant.z]} rotationY={0.6} />
      <FloorPot position={[1.55, 0, -1.98]} r={0.16} h={0.34} />
      <GLBProp name="pachira_aquatica_01" height={1.25} position={[1.55, 0.31, -1.98]} rotationY={2} />
      <group userData={{ fine: true }}>
        <GLBProp name="potted_plant_02" height={0.36} position={[dresser.x - 0.31, dresser.h, dresser.z]} />
      </group>
      </StaticRoom>
    </MaterialsProvider>
  );
}
