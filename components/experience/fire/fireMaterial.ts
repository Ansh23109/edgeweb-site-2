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
 * A small, contained bonfire (not a full-width band) positioned toward
 * the hero's right edge. The hero-wide `uv()` coordinate is first
 * remapped into a "bonfire-local" 0..1 frame sized to the bonfire's own
 * pixel footprint (via the live `uResolution` uniform, updated on
 * resize) — this keeps the noise frequencies below reading as the same
 * turbulent, multi-tongued flame texture at the new, much smaller scale,
 * rather than a single smooth blob. A soft elliptical mask in that same
 * local frame clips the flame to a rounded silhouette instead of a
 * rectangle. The stoke flare is deliberately kept in real pixel distance
 * (via uResolution) rather than the bonfire-local frame, so "how close do
 * you have to click to stoke it" stays an absolute, resolution-independent
 * distance.
 *
 * Deliberately NOT built this pass (flagged, not silently skipped): real
 * optical heat-haze distortion of the hero's HTML text, a true bloom
 * post-process pass, and smoke wisps.
 */
export function buildFireMaterial(cfg: FireConfig) {
  const uWind = uniform(new Vector2(0, 0)); // -1..1 lateral bias from pointer position
  const uGust = uniform(0); // spikes on fast pointer movement, decays
  const uStoke = uniform(new Vector3(0.5, 0, 0)); // x,y in uv space + strength (z), decays
  const uHeat = uniform(0); // 0..1 gamification heat level
  const uResolution = uniform(new Vector2(1600, 900)); // live hero size in px, see resize()

  const uvCoord = uv();
  const { centerXFrac, centerYFrac, radiusPxX, radiusPxY } = cfg.bonfire;

  const halfExtentUv = vec2(radiusPxX, radiusPxY).div(uResolution);
  // NOTE: TSL nodes overload `.sub()`/`.add()`/etc., not the raw JS
  // operators — `centerXFrac - halfExtentUv.x` would silently do the
  // wrong thing (JS arithmetic on a Node object) rather than build a
  // subtraction into the shader graph.
  const bonfireOrigin = vec2(centerXFrac, centerYFrac).sub(halfExtentUv);
  // uvCoord remapped so (0,0) is the bonfire's own bottom-left and (1,1)
  // its top-right — everything below samples this instead of the raw
  // hero-wide uv() the full-width band version used.
  const localUv = uvCoord.sub(bonfireOrigin).div(halfExtentUv.mul(2));

  const columnNoise = mx_fractal_noise_float(
    vec3(localUv.x.mul(3.2), 0.0, time.mul(0.15))
  );
  const bandHeight = oneMinus(
    saturate(
      localUv.y.div(
        columnNoise
          .mul(cfg.band.tongueVariance)
          .add(cfg.band.baseHeight)
          .add(uHeat.mul(cfg.band.heatHeightGain))
      )
    )
  );

  const warpedUv = vec2(
    localUv.x.add(uWind.x.mul(0.18)).add(uGust.mul(0.3)),
    localUv.y.sub(time.mul(cfg.motion.riseSpeed))
  );
  const domainWarp = mx_fractal_noise_float(
    vec3(warpedUv.mul(vec2(2.4, 3.0)), time.mul(cfg.motion.warpSpeed))
  );
  const turbulentUv = vec2(warpedUv.x.add(domainWarp.mul(0.15)), warpedUv.y);
  const flameNoise = mx_fractal_noise_float(
    vec3(turbulentUv.mul(vec2(3.0, 4.0)), time.mul(cfg.motion.flickerSpeed))
  );

  // Soft elliptical silhouette, in the same bonfire-local frame, centered
  // at (0.5, 0.35) — a little above the local "ground" so the mask
  // doesn't clip the hottest base of the flame.
  const maskDist = localUv.sub(vec2(0.5, 0.35)).length();
  const silhouette = oneMinus(smoothstep(0.55, 1.05, maskDist));

  // Stoke flare stays in real pixel distance so the "click close enough
  // to the bonfire" radius is resolution-independent.
  const distToStokePx = uvCoord.sub(vec2(uStoke.x, uStoke.y)).mul(uResolution).length();
  const stokeFlare = oneMinus(saturate(distToStokePx.div(90))).mul(uStoke.z);

  const baseIntensity = saturate(flameNoise.mul(0.6).add(0.4)).mul(bandHeight).mul(silhouette);
  const intensity = saturate(baseIntensity.add(stokeFlare.mul(0.6).mul(silhouette)));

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

  return { material, uniforms: { uWind, uGust, uStoke, uHeat, uResolution } };
}
