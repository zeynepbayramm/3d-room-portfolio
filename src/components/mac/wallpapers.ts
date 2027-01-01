import { cooked } from "@/lib/shapes/kitchen";
import { PAPER, paintWallpaper, paperOf } from "./paintWallpaper";

export { WALLPAPERS } from "./paintWallpaper";

const done = new Map<string, HTMLCanvasElement | ImageBitmap>();

/** A finished desktop picture. The first one is painted in the background while the page loads (lib/shapes). */
export function wallpaper(id: string) {
  const paper = paperOf(id);
  const old = done.get(paper.id) ?? (paper.id === "dawn" ? (cooked.get("dawn") as ImageBitmap | undefined) : undefined);
  if (old) return old;
  const canvas = document.createElement("canvas");
  canvas.width = PAPER.w;
  canvas.height = PAPER.h;
  paintWallpaper(id, canvas.getContext("2d")!);
  done.set(paper.id, canvas);
  return canvas;
}
