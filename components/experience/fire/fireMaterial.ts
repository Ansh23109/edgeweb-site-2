import { Vector2, Vector3, MeshBasicNodeMaterial, AdditiveBlending } from 'three/webgpu';
import {
  uv,
  time,
  uniform,
  color,
  vec2,
  vec3,
  mix,
  saturate,
  oneMinus,
  smoothstep,
  mx_fractal_noise_float,
} from 'three/tsl';
import type { FireConfig } from './fireConfig';

/**
 * buildFireMaterial
 * -------------------
 * The flame band itself: a single unlit, additively-blended plane. Two
 * layered mx_fractal_noise_float fields domain-warp each other (the
 * classic Inigo-Quilez-style "warp a noise field with another noise
 * field" trick) to read as turbulent flame rather than smooth blobs, with
 * a per-column noise offset so the band's top edge breaks into irregular
 * rising tongues instead of a flat line.
 *
 * Deliberately NOT built this pass (flagged, not silently skipped): real
 * optical heat-haze distortion of the hero's HTML text, a true bloom
 * post-process pass, and smoke wisps — each is a meaningfully separate
 * chunk of work (render-to-texture + displacement for the first, an
 * EffectComposer pipeline for the second) beyond this core effect +
 * gamification pass.
 */
export function buildFireMaterial(cfg: FireConfig) {
  const uWind = uniform(new Vector2(0, 0)); // -1..1 lateral bias from pointer position
  const uGust = uniform(0); // spikes on fast pointer movement, decays
  const uStoke = uniform(new Vector3(0.5, 0, 0)); // x,y in uv space + strength (z), decays
  const uHeat = uniform(0); // 0..1 gamification heat level

  const uvCoord = uv();

  const columnNoise = mx_fractal_noise_float(
    vec3(uvCoord.x.mul(3.2), 0.0, time.mul(0.15))
  );
  const bandHeight = oneMinus(
    saturate(
      uvCoord.y.div(
        columnNoise
          .mul(cfg.band.tongueVariance)
          .add(cfg.band.baseHeight)
          .add(uHeat.mul(cfg.band.heatHeightGain))
      )
    )
  );

  const warpedUv = vec2(
    uvCoord.x.add(uWind.x.mul(0.18)).add(uGust.mul(0.3)),
    uvCoord.y.sub(time.mul(cfg.motion.riseSpeed))
  );
  const domainWarp = mx_fractal_noise_float(
    vec3(warpedUv.mul(vec2(2.4, 3.0)), time.mul(cfg.motion.warpSpeed))
  );
  const turbulentUv = vec2(warpedUv.x.add(domainWarp.mul(0.15)), warpedUv.y);
  const flameNoise = mx_fractal_noise_float(
    vec3(turbulentUv.mul(vec2(3.0, 4.0)), time.mul(cfg.motion.flickerSpeed))
  );

  const distToStoke = uvCoord.sub(vec2(uStoke.x, uStoke.y)).length();
  const stokeFlare = oneMinus(saturate(distToStoke.div(0.22))).mul(uStoke.z);

  const baseIntensity = saturate(flameNoise.mul(0.6).add(0.4)).mul(bandHeight);
  const intensity = saturate(baseIntensity.add(stokeFlare.mul(0.6)));

  const hotColor = mix(color(cfg.colors.white), color(cfg.colors.hotBlueWhite), uHeat);

  const c1 = mix(color(0x000000), color(cfg.colors.deepRed), smoothstep(0, 0.25, intensity));
  const c2 = mix(c1, color(cfg.colors.orange), smoothstep(0.25, 0.55, intensity));
  const c3 = mix(c2, color(cfg.colors.yellow), smoothstep(0.55, 0.8, intensity));
  const final = mix(c3, hotColor, smoothstep(0.8, 1.0, intensity)).mul(cfg.band.brightness);

  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  material.colorNode = final;

  return { material, uniforms: { uWind, uGust, uStoke, uHeat } };
}
