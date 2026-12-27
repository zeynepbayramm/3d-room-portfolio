/**
 * assets-src/ → public/: makes smaller copies that suit the web.
 *   textures/<id>/<map>.jpg   → textures/<id>/<map>.webp
 *   models/<id>/<id>.gltf     → models/<id>/<id>.glb  (WebP textures + meshopt geometry)
 * The originals in assets-src/ are left alone.
 *
 * Usage:  npm run assets              (everything)
 *         npm run assets -- wood_floor alarm_clock_01   (only these)
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, simplify, simplifyPrimitive, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "assets-src");
const out = path.join(root, "public");
const only = new Set(process.argv.slice(2));
const wanted = (id) => only.size === 0 || only.has(id);
const dirs = async (d) => (existsSync(d) ? (await readdir(d, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name) : []);
const kb = (n) => `${Math.round(n / 1024)} KB`.padStart(8);

/** The site uses these four maps; "arm" is only a packed duplicate of them. */
const MAPS = { Diffuse: 82, nor_gl: 82, Rough: 72, AO: 72 };
/** Matte surfaces: roughness and AO are barely visible, so half resolution is enough for them. */
const MATTE = new Set(["white_plaster_02", "wool_boucle", "knitted_fleece", "cotton_jersey", "curly_teddy_natural"]);

for (const id of (await dirs(path.join(src, "textures"))).filter(wanted)) {
  let before = 0;
  let after = 0;
  await mkdir(path.join(out, "textures", id), { recursive: true });
  for (const [map, quality] of Object.entries(MAPS)) {
    const from = path.join(src, "textures", id, `${map}.jpg`);
    if (!existsSync(from)) continue;
    const to = path.join(out, "textures", id, `${map}.webp`);
    const half = MATTE.has(id) && (map === "Rough" || map === "AO");
    await sharp(from).resize({ width: half ? 512 : 1024, withoutEnlargement: true }).webp({ quality, effort: 6, smartSubsample: true }).toFile(to);
    before += (await stat(from)).size;
    after += (await stat(to)).size;
  }
  console.log(`${kb(before)} → ${kb(after)}  textures/${id}`);
}

/** Models with far more triangles than their size in the room needs. error = allowed deviation relative to model size. */
const SIMPLIFY = { potted_plant_01: 0.0005, potted_plant_02: 0.002 };
/** The same for pots, soil and bark alone: their surface detail is in the normal map. Leaves keep their shape. */
const SIMPLIFY_SOLID = { potted_plant_01: 0.003, potted_plant_02: 0.008, pachira_aquatica_01: 0.003, ceramic_vase_01: 0.002, potted_plant_04: 0.003 };
const solids = (error) => (doc) => {
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) if (!/lea(f|ves)/i.test(prim.getMaterial()?.getName() ?? "")) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0, error });
};

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

for (const id of (await dirs(path.join(src, "models"))).filter(wanted)) {
  const from = path.join(src, "models", id, `${id}.gltf`);
  if (!existsSync(from)) continue;
  const doc = await io.read(from);
  await doc.transform(
    dedup(),
    prune(),
    weld(),
    ...(SIMPLIFY[id] ? [simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: SIMPLIFY[id] })] : []),
    ...(SIMPLIFY_SOLID[id] ? [solids(SIMPLIFY_SOLID[id]), prune()] : []),
    textureCompress({ encoder: sharp, targetFormat: "webp", quality: 82, effort: 6 }),
    meshopt({ encoder: MeshoptEncoder, level: "high" }),
  );
  await mkdir(path.join(out, "models", id), { recursive: true });
  const to = path.join(out, "models", id, `${id}.glb`);
  await io.write(to, doc);
  console.log(`          → ${kb((await stat(to)).size)}  models/${id}`);
}
