import { PAPER, paintWallpaper } from "@/components/mac/paintWallpaper";
import { curtainGeometry, drapedCloth, pillowGeometry } from "../geometry";
import { peonies } from "../peonies";
import { teddyBear } from "../teddy";
import { trailingPlant, type TrailingPlantOpts } from "../trailingPlant";
import { weaveNormals } from "../weave";
import { glasses } from "./glasses";
import { headphones } from "./headphones";
import { laptop } from "./laptop";
import { phone } from "./phone";

/** The hanging plants. `rim` is the pot's top radius. */
export const PLANTS = {
  windowPlant: { rim: 0.1, strands: [0.55, 0.85, 0.4, 0.7, 0.95, 0.5, 0.75], spread: Math.PI, crown: 34, leafSize: 0.092, seed: 2 },
  bedPlant: { rim: 0.07, strands: [0.34, 0.2, 0.46], spread: 1, crown: 18, leafSize: 0.075, seed: 14 },
  shelfPlant: { rim: 0.082, strands: [0.42, 0.95, 0.7, 0.3], spread: 1.1, crown: 26, seed: 3 },
  wallPlantLeft: { rim: 0.068, strands: [0.3, 0.52, 0.24], spread: 0.9, crown: 18, leafSize: 0.072, seed: 21 },
  wallPlantRight: { rim: 0.068, strands: [0.22, 0.62, 0.4], spread: 0.9, crown: 18, leafSize: 0.072, seed: 22 },
} satisfies Record<string, TrailingPlantOpts>;
export type PlantName = keyof typeof PLANTS;

export const MATTRESS_W = 1.5;
const topW = MATTRESS_W;

/**
 * Every shape that takes noticeable time to work out. They are cooked in the background (kitchen.ts),
 * so a recipe may use nothing but numbers and three.js geometry: no page and no textures.
 * A new recipe also needs a place in the kitchen's ORDER.
 */
export const RECIPES = {
  teddy: teddyBear,
  weave: () => weaveNormals(),
  peonies,
  laptop,
  headphones,
  phone,
  glasses,
  /** the laptop's and the phone's picture; see wallpapers.ts, which paints it in the page where this fails */
  dawn: () => {
    const canvas = new OffscreenCanvas(PAPER.w, PAPER.h);
    paintWallpaper("dawn", canvas.getContext("2d")!);
    return canvas.transferToImageBitmap();
  },
  windowPlant: () => trailingPlant(PLANTS.windowPlant),
  bedPlant: () => trailingPlant(PLANTS.bedPlant),
  shelfPlant: () => trailingPlant(PLANTS.shelfPlant),
  wallPlantLeft: () => trailingPlant(PLANTS.wallPlantLeft),
  wallPlantRight: () => trailingPlant(PLANTS.wallPlantRight),
  // bed
  duvet: () => drapedCloth({ topW, topL: 1.62, dropL: 0.3, dropR: 0.3, dropFoot: 0.28, dropHead: 0, edgeR: 0.07, wrinkle: 0.022, seed: 4, texSize: 0.62 }),
  sherpa: () => drapedCloth({ topW, topL: 0.62, dropL: 0.26, dropR: 0.26, dropFoot: 0, dropHead: 0, edgeR: 0.06, wrinkle: 0.02, folds: 0.025, seed: 8, texSize: 0.45 }),
  knit: () => drapedCloth({ topW, topL: 0.34, dropL: 0.2, dropR: 0.22, dropFoot: 0, dropHead: 0, edgeR: 0.07, wrinkle: 0.012, folds: 0.02, seed: 12, texSize: 0.4 }),
  foldBack: () => drapedCloth({ topW, topL: 0.24, dropL: 0.29, dropR: 0.29, dropFoot: 0, dropHead: 0, edgeR: 0.08, wrinkle: 0.012, seed: 4, segZ: 30, texSize: 1 }),
  pillowBig: () => pillowGeometry(0.66, 0.42, 0.18, { seed: 2, seg: 30, lumpy: 0.16 }),
  pillowMid: () => pillowGeometry(0.5, 0.36, 0.15, { seed: 6, seg: 28, lumpy: 0.14 }),
  pillowSmall: () => pillowGeometry(0.44, 0.3, 0.13, { seed: 9, seg: 28, lumpy: 0.14 }),
  // window bench, peg rail, window
  cushion: () => pillowGeometry(0.36, 0.34, 0.13, { seed: 31, seg: 26, lumpy: 0.14 }),
  cushionSmall: () => pillowGeometry(0.3, 0.28, 0.12, { seed: 37, seg: 26, lumpy: 0.14 }),
  bag: () => pillowGeometry(0.34, 0.36, 0.07, { seed: 41, seg: 24, pinch: 0.02, lumpy: 0.25 }),
  curtain: () => curtainGeometry(0.4, 2.46, { pleat: 0.075, depth: 0.026 }),
  curtainSecond: () => curtainGeometry(0.4, 2.46, { pleat: 0.075, depth: 0.026, seed: 9 }),
};
export type RecipeName = keyof typeof RECIPES;
