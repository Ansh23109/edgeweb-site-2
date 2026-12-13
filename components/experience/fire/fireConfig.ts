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
  band: {
    baseHeight: 0.27, // fraction of hero height the flame band occupies at rest
    heatHeightGain: 0.12, // extra band height at full heat
    tongueVariance: 0.08,
    brightness: 0.68, // overall dimming so the band never washes out text above it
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
    countDesktop: 90,
    countMobile: 45,
    mobileBreakpointPx: 700,
    baseSpeed: 55, // px/sec rise
    speedVariance: 30,
    driftAmplitude: 18,
    baseRadius: 2.2,
    radiusVariance: 1.6,
    catchableRadius: 5.5,
    catchableIntervalMs: [4000, 7000],
    catchableHitRadiusPx: 46,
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
