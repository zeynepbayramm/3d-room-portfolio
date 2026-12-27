"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Pass } from "postprocessing";
import * as THREE from "three";
import { FX } from "@/config/render";

const { shutter, max, samples, from } = FX.motionBlur;

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D map;
uniform sampler2D depth;
uniform mat4 toWorld;
uniform mat4 before;
uniform float amount;
varying vec2 vUv;
void main() {
  // where this point of the room was in the picture one frame ago
  vec4 world = toWorld * vec4(vec3(vUv, texture2D(depth, vUv).r) * 2.0 - 1.0, 1.0);
  vec4 old = before * vec4(world.xyz / world.w, 1.0);
  vec2 way = old.w > 0.0 ? (vUv - (old.xy / old.w * 0.5 + 0.5)) * amount : vec2(0.0);
  way *= min(1.0, ${max.toFixed(4)} / max(length(way), 1e-6));
  vec4 sum = vec4(0.0);
  for (int i = 0; i < ${samples}; i++) {
    sum += texture2D(map, vUv + way * ((float(i) + 0.5) / ${samples.toFixed(1)} - 0.5));
  }
  gl_FragColor = sum / ${samples.toFixed(1)};
}`;

/**
 * Light blur along the way the picture moves, from the movement of the camera alone.
 * The pass switches itself off while the camera rests or moves slowly, so a still picture costs nothing.
 */
class MotionBlurPass extends Pass {
  private material: THREE.ShaderMaterial;
  private view = new THREE.Matrix4();
  private seen = 0;

  constructor(private eye: THREE.Camera) {
    super("MotionBlurPass");
    this.needsDepthTexture = true;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: null },
        depth: { value: null },
        toWorld: { value: new THREE.Matrix4() },
        before: { value: new THREE.Matrix4() },
        amount: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.fullscreenMaterial = this.material;
  }

  setDepthTexture(texture: THREE.Texture) {
    this.material.uniforms.depth.value = texture;
  }

  /** Called before each frame is drawn, after the camera has moved. */
  follow(delta: number) {
    const u = this.material.uniforms;
    const { eye } = this;
    eye.updateMatrixWorld();
    u.before.value.copy(this.view);
    this.view.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    u.toWorld.value.copy(this.view).invert();
    // how far a point 2 m ahead, off the middle, travels across the picture per second
    const point = new THREE.Vector3(1, 0.5, -2).applyMatrix4(eye.matrixWorld);
    const old = point.clone().applyMatrix4(u.before.value);
    const now = point.applyMatrix4(this.view);
    const speed = Math.hypot(now.x - old.x, now.y - old.y) / 2 / Math.max(delta, 1e-3);
    // the same blur at any frame rate, as with a camera's fixed shutter time
    u.amount.value = shutter / Math.max(delta, 1 / 240);
    // the first frames run behind the loader: drawing once there prepares the shader
    this.enabled = this.seen < 3 || (delta < 0.1 && speed > from);
    if (this.seen++ < 3) u.amount.value = 0;
  }

  render(renderer: THREE.WebGLRenderer, input: THREE.WebGLRenderTarget, output: THREE.WebGLRenderTarget) {
    this.material.uniforms.map.value = input.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : output);
    renderer.render(this.scene, this.camera);
  }
}

/** Sits inside the effect composer. Must come after the camera in the scene, so it sees this frame's pose. */
export default function MotionBlur() {
  const camera = useThree((s) => s.camera);
  const pass = useMemo(() => new MotionBlurPass(camera), [camera]);
  useEffect(() => () => pass.dispose(), [pass]);
  useFrame((_, delta) => pass.follow(delta));
  return <primitive object={pass} dispose={null} />;
}
