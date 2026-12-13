/**
 * fireConfig
 * ----------
 * Central tuning for the hero's fire overlay — colors, motion speeds,
 * ember counts and the heat-meter's gamification curve — mirroring the
 * moltenConfig.ts pattern from phase (b) so none of this requires touching
 * shader/simulation code to re-balance.
 *
 * Rendering approach: domain-warped fractal noise (FBM), not a full
 * Navier–Stokes fluid sim — the brief's own stated "acceptable fallback",
 * chosen deliberately for mobile performance headroom alongside the
 * already-shipped Molten Signal hero material running in the same section.
 */
export const fireConfig = {
  colors: {
    deepRed: 0x5c0f08,
    orange: 0xff6a00,
    yellow: 0xffd166,
    white: 0xffffff,
    hotBlueWhite: 0xcfe8ff,
    emberCore: 0xfff2d9,
    catchableGold: 0xffcf6b,
  },
  bonfire: {
    // Fractions of the hero's own width/height (0,0 = bottom-left) and a
    // fixed pixel radius, so the bonfire stays a consistent physical size
    // regardless of hero width — see fireMaterial.ts's local-frame remap.
    centerXFrac: 0.86,
    centerYFrac: 0.1,
    radiusPxX: 110,
    radiusPxY: 150,
  },
  band: {
    // These now read as fractions of the bonfire's own local frame (built
    // in fireMaterial.ts), not the hero's height — a contained flame needs
    // to fill most of its own box, not a sliver of it.
    baseHeight: 0.6,
    heatHeightGain: 0.22,
    tongueVariance: 0.16,
    brightness: 0.85,
  },
  motion: {
    riseSpeed: 0.32,
    warpSpeed: 0.1,
    flickerSpeed: 0.22,
    windLerp: 0.08,
    gustDecay: 0.93,
    gustGain: 0.025, // gust strength added per px/frame of pointer speed
    stokeDecayPerSecond: 0.9, // stoke flare strength multiplier per second
  },
  embers: {
    countDesktop: 26,
    countMobile: 14,
    mobileBreakpointPx: 700,
    baseSpeed: 45, // px/sec rise
    speedVariance: 25,
    driftAmplitude: 14,
    baseRadius: 2,
    radiusVariance: 1.4,
    catchableRadius: 5,
    catchableIntervalMs: [4000, 7000],
    catchableHitRadiusPx: 46,
    // Embers now spawn from the bonfire's own footprint instead of
    // scattering across the full hero width — see embers.ts.
    spawnSpreadPxX: 70,
  },
  heat: {
    riseFromPointerPxPerFrame: 0.00012,
    riseFromStoke: 0.14,
    riseFromCatch: 0.18,
    decayPerFrame: 0.0022,
    max: 1,
  },
  quality: {
    maxDprDesktop: 2,
    maxDprMobile: 1.3,
  },
} as const;

export type FireConfig = typeof fireConfig;
