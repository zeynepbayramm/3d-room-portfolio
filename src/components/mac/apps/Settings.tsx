"use client";

import { useEffect, useRef } from "react";
import { cookShapes } from "@/lib/shapes/kitchen";
import { setDesktop, useDesktop } from "../store";
import { WALLPAPERS, wallpaper } from "../wallpapers";

export function Paper({ id, w, h, className }: { id: string; w: number; h: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    // while the page loads, the first picture is still being painted in the background
    void cookShapes().then(() => alive && ref.current?.getContext("2d")?.drawImage(wallpaper(id), 0, 0, w, h));
    return () => {
      alive = false;
    };
  }, [id, w, h]);
  return <canvas ref={ref} width={w} height={h} className={className} aria-hidden="true" />;
}

export default function Settings() {
  const { wallpaper: current, dark } = useDesktop();
  return (
    <div className="mac-scroll mac-page" tabIndex={0} role="region" aria-label="Settings">
      <h4>Appearance</h4>
      <div className="mac-choice">
        {[false, true].map((d) => (
          <button key={String(d)} type="button" aria-pressed={dark === d} className="mac-button" onClick={() => setDesktop({ dark: d })}>{d ? "Dark" : "Light"}</button>
        ))}
      </div>
      <h4>Wallpaper</h4>
      <div className="mac-papers">
        {WALLPAPERS.map((p) => (
          <button key={p.id} type="button" aria-pressed={current === p.id} onClick={() => setDesktop({ wallpaper: p.id })}>
            <Paper id={p.id} w={320} h={200} />
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
