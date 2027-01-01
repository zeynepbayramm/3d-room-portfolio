import { cooked } from "./kitchen";
import { unpack } from "./pack";
import { RECIPES, type RecipeName } from "./recipes";

export type Shapes = { [K in RecipeName]: ReturnType<(typeof RECIPES)[K]> };
const served = new Map<RecipeName, unknown>();

/** A generated shape by name, from the background kitchen if it is ready there. The same object every time. */
export function shape<K extends RecipeName>(name: K): Shapes[K] {
  if (!served.has(name)) {
    const dish = cooked.get(name);
    served.set(name, dish === undefined ? RECIPES[name]() : unpack(dish));
    cooked.delete(name);
  }
  return served.get(name) as Shapes[K];
}
