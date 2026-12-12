'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

/**
 * Experience
 * ----------
 * Homepage-only foundation layer for the "Molten Signal" GPU redesign
 * (phase a of a multi-phase rollout — see /Users/anshkashyap/.claude/plans).
 * Renders nothing visible yet. It exists to:
 *
 * 1. Record which GPU tier a later phase's real renderer should target
 *    (`document.documentElement.dataset.gpuTier`), so phase (b) can read it
 *    instead of re-deriving feature detection from scratch.
 * 2. Drive Lenis smooth-scroll. This has to live in a mounted React
 *    component rather than content/home/script.js, because that file is
 *    injected as a raw inline <script> string (see app/page.js), not a
 *    module — it can't `import` an npm package. This component can, since
 *    Next bundles it normally as part of the app's own JS (same-origin,
 *    no CSP change needed).
 *
 * Gated behind prefers-reduced-motion exactly like every other effect in
 * content/home/script.js — skips Lenis entirely when the visitor has
 * reduced motion on; native (instant) scroll stands in.
 */
export default function Experience() {
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let gpuTier: 'webgpu' | 'webgl2' | 'none' = 'none';
    if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
      gpuTier = 'webgpu';
    } else {
      const probe = document.createElement('canvas');
      if (probe.getContext('webgl2')) gpuTier = 'webgl2';
    }
    document.documentElement.dataset.gpuTier = gpuTier;

    if (reduceMotion) return;

    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });

    let rafId = requestAnimationFrame(function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return null;
}
