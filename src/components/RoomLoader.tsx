"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { cookShapes } from "@/lib/shapes/kitchen";
import OpeningScreen from "./OpeningScreen";

// WebGL cannot render on the server – load the experience on the client only.
const RoomExperience = dynamic(() => import("./RoomExperience"), { ssr: false });

/** The opening screen lives out here, in the page's HTML, so it shows at once and never restarts. */
export default function RoomLoader() {
  const [progress, setProgress] = useState(0);
  const [painted, setPainted] = useState(false);
  // the shapes need no 3D code from the page, so they start while it is still downloading
  useEffect(() => void cookShapes(), []);
  const onPainted = useCallback(() => setPainted(true), []);
  return (
    <>
      <RoomExperience onProgress={setProgress} onPainted={onPainted} />
      <OpeningScreen progress={progress} ready={painted} />
    </>
  );
}
