import { useGLTF } from "@react-three/drei";
import { cookShapes } from "@/lib/shapes/kitchen";
import { usePictures } from "@/lib/pictures";
import { modelFile } from "./GLBProp";
import { pbrFiles } from "./pbr";
import { LEAF_FILES } from "./TrailingPlant";

const MODELS = ["potted_plant_01", "potted_plant_02", "potted_plant_04", "pachira_aquatica_01", "ceramic_vase_01", "alarm_clock_01"];
/** the same lists as in materials.tsx, Floor.tsx and TrailingPlant.tsx; one that is missing here still loads, only later */
const PICTURES = [
  pbrFiles("oak_veneer_01"),
  pbrFiles("laminate_floor_02"),
  pbrFiles("white_plaster_02", false),
  pbrFiles("wool_boucle", false),
  pbrFiles("knitted_fleece", false),
  pbrFiles("curly_teddy_natural", false),
  LEAF_FILES,
];

/** Asks for everything at once. Otherwise each part of the room starts loading only when the one before it is done. */
export function preloadRoom() {
  void cookShapes();
  for (const name of MODELS) useGLTF.preload(modelFile(name));
  for (const files of PICTURES) usePictures.preload(files);
}
