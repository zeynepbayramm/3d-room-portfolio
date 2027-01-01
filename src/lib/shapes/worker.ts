import "./stage";
import { pack, type Packed } from "./pack";
import { RECIPES, type RecipeName } from "./recipes";

const kitchen = self as unknown as { onmessage: (e: MessageEvent<RecipeName>) => void; postMessage: (message: unknown, move: Transferable[]) => void };

kitchen.onmessage = ({ data: name }) => {
  const move = new Set<Transferable>();
  let dish: Packed;
  try {
    dish = pack(RECIPES[name](), move);
  } catch {
    // left out: the page then makes this one itself
  }
  kitchen.postMessage({ name, dish }, [...move]);
};
