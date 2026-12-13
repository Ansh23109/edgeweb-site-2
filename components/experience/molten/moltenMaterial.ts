import { Vector2, MeshBasicNodeMaterial } from 'three/webgpu';
import {
  uv,
  time,
  uniform,
  color,
  vec2,
  vec3,
  mix,
  dot,
  pow,
  saturate,
  oneMinus,
  normalize,
  cross,
  fract,
  abs,
  positionLocal,
  positionView,
  positionViewDirection,
  dFdx,
  dFdy,
  mx_fractal_noise_float,
} from 'three/tsl';
import type { MoltenConfig } from './moltenConfig';

/**
 * buildMoltenMaterial
 * --------------------
 * The "liquid chrome" surface for the Molten Signal hero: a procedural,
 * unlit (MeshBasicNodeMaterial — no scene lights required) TSL shader
 * graph running on whichever backend WebGPURenderer picked (WebGPU or its
 * automatic WebGL2 fallback — same node graph either way).
 *
 * How it reads, physically:
 *  - Two layered fractal-noise fields drift slowly to pick a base color
 *    between the brand's maroon/ember accents (the "molten" part).
 *  - Vertex displacement from the first noise field, re-sampled as a
 *    screen-space normal via dFdx/dFdy (the classic "flat normal from
 *    derivatives" trick — cheaper and more robust than finite-differencing
 *    the noise function by hand), drives a Fresnel rim that catches a cold
 *    chrome highlight at grazing angles (the "chrome" part).
 *  - A diagonal sine sheen sweeps across over time, and a pointer-driven
 *    ripple blooms ember-orange where the visitor's cursor rests.
 *
 * Returns the live uniforms so the mounting component can drive them
 * (pointer position, drift offset) from its own rAF loop without
 * reaching back into the node graph.
 */
export function buildMoltenMaterial(cfg: MoltenConfig) {
  const uPointer = uniform(new Vector2(0, 0)); // -1..1, hero-local, Y-up
  const uPointerStrength = uniform(0); // 0..1, eases in on move / out when idle
  const uDrift = uniform(new Vector2(0, 0)); // slow ambient UV drift, accumulated in JS

  const uvCoord = uv();
  const driftedUv = uvCoord.add(uDrift);

  const n1 = mx_fractal_noise_float(
    vec3(driftedUv.mul(cfg.surface.noiseScale), time.mul(0.05))
  );
  const n2 = mx_fractal_noise_float(
    vec3(driftedUv.mul(cfg.surface.noiseScale * 2.1).add(vec2(5.2, 1.7)), time.mul(0.035))
  );

  const pointerUv = vec2(0.5, 0.5).add(uPointer.mul(0.5));
  const distToPointer = uvCoord.sub(pointerUv).length();
  const ripple = oneMinus(saturate(distToPointer.div(cfg.surface.rippleRadius))).mul(
    uPointerStrength
  );

  const displacement = n1
    .mul(cfg.surface.displacementAmplitude)
    .add(ripple.mul(cfg.surface.rippleAmplitude));

  const material = new MeshBasicNodeMaterial();
  material.positionNode = positionLocal.add(vec3(0, 0, displacement));

  // Screen-space flat normal from the already-displaced view-space position
  // (positionView reflects positionNode's displacement once interpolated
  // into the fragment stage) — avoids re-evaluating the noise graph twice
  // just to finite-difference a normal.
  const flatNormal = normalize(cross(dFdx(positionView), dFdy(positionView)));
  const fresnel = pow(
    oneMinus(saturate(dot(flatNormal, positionViewDirection))),
    cfg.surface.fresnelPower
  );

  const baseDark = color(cfg.colors.base);
  const accentMix = mix(color(cfg.colors.accent), color(cfg.colors.accentBright), n2.mul(0.5).add(0.5));
  // A small constant ambient floor keeps the plate reading as dim lit
  // metal at rest, rather than crushing to near-black under the hero's
  // vignette before any Fresnel/ripple highlight kicks in.
  const baseMix = mix(baseDark, accentMix, saturate(n1.mul(0.6).add(0.4))).add(
    color(cfg.colors.accent).mul(cfg.surface.ambientGlow)
  );
  const chromeMix = mix(baseMix, color(cfg.colors.chromeHighlight), fresnel);

  const sheenCoord = uvCoord.x.add(uvCoord.y).sub(time.mul(cfg.surface.sheenSpeed));
  const sheenWave = oneMinus(saturate(abs(fract(sheenCoord).sub(0.5)).mul(2)));
  const sheen = pow(sheenWave, cfg.surface.sheenSharpness).mul(cfg.surface.sheenIntensity);

  const emberGlow = color(cfg.colors.ember).mul(ripple.mul(cfg.surface.emberStrength));

  material.colorNode = chromeMix.add(vec3(sheen, sheen, sheen)).add(emberGlow);

  return { material, uniforms: { uPointer, uPointerStrength, uDrift } };
}
