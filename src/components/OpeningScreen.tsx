"use client";

import { useEffect, useState } from "react";
import OpeningTeddy from "./openingTeddy/OpeningTeddy";
import css from "./OpeningScreen.module.css";

type Props = {
  /** 0-100. Files arrive in several batches, so this can reach 100 more than once. */
  progress: number;
  /** The first pictures of the room are on the screen. Only this closes the opening screen. */
  ready: boolean;
};

/** Part of the page's HTML, so the teddy is there before any script has loaded. */
export default function OpeningScreen({ progress, ready }: Props) {
  const [gone, setGone] = useState(false);
  const [shown, setShown] = useState(0);
  useEffect(() => setShown((s) => Math.max(s, ready ? 100 : Math.min(progress, 99))), [progress, ready]);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setGone(true), 700);
    return () => clearTimeout(t);
  }, [ready]);
  if (gone) return null;
  return (
    <div className={`${css.screen} ${ready ? css.leaving : ""}`}>
      <OpeningTeddy />
      {/* seen by screen readers only: the picture itself is endless */}
      <div className="sr-only" role="progressbar" aria-label="Loading the room" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shown)} />
    </div>
  );
}
