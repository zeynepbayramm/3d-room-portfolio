/** Longest piece of work in one go, in ms: short enough for the opening animation to keep moving. */
const SLICE = 6;

/** Lets the page catch its breath: draw a frame, answer a click. */
export const rest = () => new Promise<void>((go) => setTimeout(go));

/** Does one job per item, with a rest whenever a slice is used up. Stops early when `alive` says so. */
export async function inPortions<T>(items: Iterable<T>, job: (item: T) => void, alive: () => boolean) {
  let start = performance.now();
  for (const item of items) {
    if (!alive()) return;
    job(item);
    if (performance.now() - start < SLICE) continue;
    await rest();
    start = performance.now();
  }
}
