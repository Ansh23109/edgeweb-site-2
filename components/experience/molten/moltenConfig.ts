/**
 * moltenConfig
 * ------------
 * Single source of truth for the "Molten Signal" GPU material's colors,
 * motion speeds and shader intensities — per the brief's own request for
 * "one central config ... so I can art-direct without touching shader code."
 * Values mirror the CSS tokens in content/home/style.css (`--accent`,
 * `--accent-bright`, `--chrome-highlight`, `--ember`) so the WebGPU/WebGL
 * hero material and the static CSS fallback read as the same material.
 */

export const moltenConfig = {
  colors: {
    base: 0x1b1719,
    accent: 0x7a1b34,
    accentBright: 0xb23a57,
    chromeHighlight: 0xe8dcd2,
    ember: 0xff7a4d,
  },
  motion: {
    // Lerp factors (how quickly a value chases its target each frame) —
    // same "chase, don't snap" pattern as HeroVortex's vanishing point.
    pointerLerp: 0.07,
    pointerStrengthRiseLerp: 0.18,
    pointerStrengthDecayLerp: 0.02,
    driftSpeedX: 0.015,
    driftSpeedY: 0.01,
  },
  surface: {
    noiseScale: 1.6,
    // Local-unit (0..1 plane) displacement, scaled up by
    // Math.min(width, height) in world space at render time — see the
    // mesh.scale.set() comment in MoltenHeroCanvas.tsx.
    displacementAmplitude: 0.018,
    rippleRadius: 0.22,
    rippleAmplitude: 0.065,
    fresnelPower: 1.6,
    ambientGlow: 0.14,
    sheenSpeed: 0.05,
    sheenSharpness: 10,
    sheenIntensity: 0.5,
    emberStrength: 2.6,
  },
  quality: {
    maxDprDesktop: 2,
    maxDprMobile: 1.3,
    mobileBreakpointPx: 700,
    segmentsX: 90,
    segmentsY: 56,
  },
} as const;

export type MoltenConfig = typeof moltenConfig;
