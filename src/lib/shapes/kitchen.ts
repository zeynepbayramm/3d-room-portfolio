import type { RecipeName } from "./recipes";
import type { Packed } from "./pack";

/**
 * Cooks the room's generated shapes in the background, on other processor cores, while the page stays free
 * for the opening animation. No three.js in here: this runs before the big script has even arrived.
 */

/** slowest first, so that the long ones do not end up last in line */
const ORDER: RecipeName[] = ["teddy", "weave", "dawn", "windowPlant", "shelfPlant", "peonies", "duvet", "sherpa", "knit", "bedPlant", "wallPlantLeft", "wallPlantRight", "laptop", "headphones", "phone", "glasses", "foldBack", "pillowBig", "pillowMid", "pillowSmall", "cushion", "cushionSmall", "bag", "curtain", "curtainSecond"];
const COOKS = 3;

export const cooked = new Map<RecipeName, Packed>();
let all: Promise<void> | null = null;

/** Resolves when everything is ready. Anything missing after a failure is built on the spot by shape(). */
export function cookShapes(): Promise<void> {
  return (all ??= new Promise<void>((done) => {
    const queue = [...ORDER];
    let busy = 0;
    const hire = () => {
      let worker: Worker;
      try {
        worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      } catch {
        return;
      }
      busy++;
      const leave = () => {
        worker.terminate();
        if (--busy === 0) done();
      };
      const next = () => {
        const name = queue.shift();
        if (name) worker.postMessage(name);
        else leave();
      };
      worker.onmessage = ({ data }: MessageEvent<{ name: RecipeName; dish: Packed }>) => {
        if (data.dish !== undefined) cooked.set(data.name, data.dish);
        next();
      };
      worker.onerror = leave;
      next();
    };
    const cores = navigator.hardwareConcurrency || 2;
    for (let i = Math.min(COOKS, Math.max(1, cores - 1)); i > 0; i--) hire();
    if (!busy) done();
  }));
}
