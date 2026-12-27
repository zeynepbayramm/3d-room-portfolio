import * as THREE from "three";

export type Surface = {
  /** noise cells per metre along x, y, z (unequal values stretch it, e.g. along wood grain) */
  scale?: [number, number, number];
  /** brightness variation, 0.06 = ±3 % */
  tone?: number;
  /** roughness variation, added to the roughness map */
  rough?: number;
  /** Fresnel edge: light caught by fibres or glass at grazing angles */
  rim?: number;
  rimPower?: number;
  /** transparent materials: opacity reached at grazing angles */
  edgeOpacity?: number;
};

const NOISE = /* glsl */ `
varying vec3 vSurf;
float sHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sNoise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sHash(i), sHash(i + vec3(1,0,0)), f.x), mix(sHash(i + vec3(0,1,0)), sHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sHash(i + vec3(0,0,1)), sHash(i + vec3(1,0,1)), f.x), mix(sHash(i + vec3(0,1,1)), sHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// two octaves, second one rotated so no grid shows
float sFbm(vec3 p){ return sNoise(p) * 0.65 + sNoise(p.zxy * 2.63 + 7.1) * 0.35; }
`;
const FINISH = /* glsl */ `
uniform vec3 sfScale;
uniform vec2 sfNoise; // tone, roughness
uniform vec2 sfRim; // strength, power
uniform float sfEdge;
`;

type Shader = { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> };

/**
 * Adds the surface noise and Fresnel edge to a compiled standard-material shader.
 * The numbers are uniforms, so all surfaces share a few programs (compiling one takes the browser far longer than using it).
 */
export function patchSurface(shader: Shader, { scale = [3, 3, 3], tone = 0, rough = 0, rim = 0, rimPower = 3, edgeOpacity }: Surface) {
  shader.uniforms.sfScale = { value: new THREE.Vector3(...scale) };
  shader.uniforms.sfNoise = { value: new THREE.Vector2(tone, rough) };
  shader.uniforms.sfRim = { value: new THREE.Vector2(rim, rimPower) };
  shader.uniforms.sfEdge = { value: edgeOpacity ?? 0 };
  shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSurf;").replace(
    "#include <project_vertex>",
    `#include <project_vertex>
    vec4 sW = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      sW = instanceMatrix * sW;
    #endif
    vSurf = (modelMatrix * sW).xyz;`
  );
  let fs = shader.fragmentShader.replace("#include <common>", `#include <common>\n${NOISE}${FINISH}`);
  fs = fs.replace("#include <color_fragment>", "#include <color_fragment>\nfloat sN = sFbm(vSurf * sfScale) - 0.5;\ndiffuseColor.rgb *= 1.0 + sN * sfNoise.x;");
  fs = fs.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + sN * sfNoise.y, 0.05, 1.0);");
  if (rim || edgeOpacity !== undefined)
    fs = fs.replace(
      "#include <opaque_fragment>",
      `float sF = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), sfRim.y);
      ${edgeOpacity === undefined ? "outgoingLight += (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse) * sF * sfRim.x;" : "diffuseColor.a = mix(diffuseColor.a, sfEdge, sF);"}
      #include <opaque_fragment>`
    );
  shader.fragmentShader = fs;
}

export function withSurface<M extends THREE.Material>(material: M, surface: Surface): M {
  material.onBeforeCompile = (s) => patchSurface(s, surface);
  const key = `surface:${surface.edgeOpacity !== undefined ? "edge" : surface.rim ? "rim" : "plain"}`;
  material.customProgramCacheKey = () => key;
  return material;
}
