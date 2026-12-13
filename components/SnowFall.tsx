'use client';

import { useEffect, useRef } from 'react';

/**
 * SnowFall
 * ---------
 * A purely decorative falling-snow layer, scoped to the hero section
 * only — plain 2D canvas, no WebGL/Three.js, deliberately: it's always
 * on and not tied to real weather data (a conscious choice over a
 * geolocation + weather-API version, which would add a permission
 * prompt and an external dependency for a seasonal decorative touch).
 *
 * Kept as a lightweight 2D canvas rather than a third GPU context in
 * this hero — same reasoning as HeroVortex: a few dozen soft circles
 * drifting down don't need a shader, and the hero already runs two
 * independent WebGPU/WebGL2 canvases (Molten Signal + the fire
 * overlay).
 *
 * Renders in front of the hero copy (a high z-index, unlike the molten
 * and fire layers which deliberately stay behind the text) because real
 * snow falls in front of whatever's behind it — kept legible by staying
 * small, sparse and low-opacity rather than by stacking order.
 */

const FLAKE_COUNT_DESKTOP = 60;
const FLAKE_COUNT_MOBILE = 32;
const MOBILE_BREAKPOINT_PX = 700;
const MAX_DEVICE_PIXEL_RATIO = 2;

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  driftPhase: number;
  opacity: number;
}

export default function SnowFall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const heroEl = canvas.parentElement;
    if (!heroEl) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let rafId = 0;

    function isMobileWidth() {
      return width < MOBILE_BREAKPOINT_PX;
    }

    function spawnFlake(randomY: boolean): Flake {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10,
        radius: 1.2 + Math.random() * 2.2,
        speed: 14 + Math.random() * 22,
        drift: 10 + Math.random() * 20,
        driftPhase: Math.random() * Math.PI * 2,
        opacity: 0.25 + Math.random() * 0.45,
      };
    }

    function resize() {
      const rect = heroEl!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;

      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = isMobileWidth() ? FLAKE_COUNT_MOBILE : FLAKE_COUNT_DESKTOP;
      flakes = Array.from({ length: count }, () => spawnFlake(true));
    }

    resize();
    window.addEventListener('resize', resize);

    let isHeroVisible = true;
    let isTabVisible = document.visibilityState !== 'hidden';
    const intersectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) isHeroVisible = entry.isIntersecting;
    });
    intersectionObserver.observe(heroEl);
    function handleVisibilityChange() {
      isTabVisible = document.visibilityState !== 'hidden';
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let lastTime = performance.now();
    function frame(now: number) {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!isHeroVisible || !isTabVisible) return;

      ctx!.clearRect(0, 0, width, height);
      ctx!.fillStyle = '#ffffff';

      for (const f of flakes) {
        f.y += f.speed * dt;
        f.x += Math.sin(now * 0.001 + f.driftPhase) * f.drift * dt * 0.3;

        if (f.y > height + 10) {
          Object.assign(f, spawnFlake(false));
        }

        ctx!.globalAlpha = f.opacity;
        ctx!.beginPath();
        ctx!.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
    }
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      intersectionObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 4,
        pointerEvents: 'none',
      }}
    />
  );
}
