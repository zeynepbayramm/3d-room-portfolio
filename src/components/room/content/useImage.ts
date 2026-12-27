import { useEffect, useState } from "react";

/** Loads a picture for a canvas; null while loading, when src is empty, or if it fails. */
export function useImage(src: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    setImg(null);
    if (!src) return;
    let live = true;
    const el = new Image();
    el.onload = () => live && setImg(el);
    el.onerror = () => console.warn(`Image could not be loaded: ${src}`);
    el.src = src;
    return () => {
      live = false;
    };
  }, [src]);
  return img;
}
