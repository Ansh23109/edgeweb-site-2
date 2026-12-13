'use client';

import { useEffect, useRef } from 'react';
import {
  WebGPURenderer,
  Scene,
  OrthographicCamera,
  Mesh,
  PlaneGeometry,
} from 'three/webgpu';
import { moltenConfig } from './moltenConfig';
import { buildMoltenMaterial } from './moltenMaterial';

/**
 * MoltenHeroCanvas
 * -----------------
 * Phase (b) of the GPU redesign: the hero's real-time "liquid chrome"
 * material, replacing the flat `.molten-surface` CSS gradient as the
 * visible backdrop (that CSS gradient stays underneath, untouched, as the
 * fallback for `prefers-reduced-motion`, no-JS, and any WebGPU/WebGL
 * context failure — this component never removes it, only draws over it).
 *
 * Renderer: three's `WebGPURenderer`, which auto-detects and falls back to
 * a WebGL2 backend when `navigator.gpu` isn't available — confirmed by
 * reading three's own source (`WebGPURenderer` constructor sets
 * `getFallback` to a `WebGLBackend` unless `forceWebGL` is passed). No
 * separate WebGL code path is maintained here; same TSL node graph either
 * way, per the brief's "automatic WebGL2 fallback using the same visual
 * language."
 *
 * Camera: orthographic, sized in CSS pixels to exactly match the hero's
 * box — avoids perspective/FOV math entirely for a flat full-bleed plate.
 *
 * Layering convention (matches HeroVortex.tsx): absolutely positioned,
 * `pointerEvents: none`, inert under `prefers-reduced-motion`. Sits at
 * z-index -1, one layer behind HeroVortex's z-index 0 particle streaks, so
 * the two GPU layers read as one material with glowing streaks drifting
 * across a liquid-metal surface.
 *
 * Deliberately NOT handled this phase (flagged for phase (g) — performance
 * tuning — rather than guessed at now): explicit WebGPU device-loss
 * recovery. A failure during initial setup is caught and falls back to the
 * static CSS plate; a device lost mid-session after that point is not
 * separately recovered.
 */
export default function MoltenHeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const heroEl = canvas.parentElement;
    if (!heroEl) return;

    let disposed = false;
    // Typed `any` — three/webgpu ships no .d.ts this version (see
    // types/three-webgpu.d.ts), so its exports are untyped namespaces.
    let renderer: any = null;
    let geometry: any = null;
    let cleanupInner: (() => void) | null = null;

    (async () => {
      try {
        renderer = new WebGPURenderer({ canvas, alpha: true, antialias: true });
        renderer.setClearColor(0x000000, 0);

        const scene = new Scene();
        const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
        camera.position.z = 5;

        const { material, uniforms } = buildMoltenMaterial(moltenConfig);
        geometry = new PlaneGeometry(
          1,
          1,
          moltenConfig.quality.segmentsX,
          moltenConfig.quality.segmentsY
        );
        const mesh = new Mesh(geometry, material);
        scene.add(mesh);

        let width = 0;
        let height = 0;

        function isMobileWidth() {
          return width < moltenConfig.quality.mobileBreakpointPx;
        }

        function resize() {
          const rect = heroEl!.getBoundingClientRect();
          width = Math.max(rect.width, 1);
          height = Math.max(rect.height, 1);

          camera.left = -width / 2;
          camera.right = width / 2;
          camera.top = height / 2;
          camera.bottom = -height / 2;
          camera.updateProjectionMatrix();

          // Z must scale with the plane too — PlaneGeometry's own
          // displacement (authored in 0..1 local-unit space, see
          // moltenMaterial.ts) would otherwise be thousands of times
          // smaller than the X/Y span once those scale up to real pixel
          // dimensions, leaving the dFdx/dFdy-derived normals flat and the
          // Fresnel rim invisible.
          mesh.scale.set(width, height, Math.min(width, height));

          const dpr = Math.min(
            window.devicePixelRatio || 1,
            isMobileWidth() ? moltenConfig.quality.maxDprMobile : moltenConfig.quality.maxDprDesktop
          );
          renderer!.setPixelRatio(dpr);
          renderer!.setSize(width, height, false);
          canvas!.style.width = `${width}px`;
          canvas!.style.height = `${height}px`;
        }

        resize();
        window.addEventListener('resize', resize);

        // ---- pointer: same "chase the target" easing as HeroVortex ----
        const isFinePointer = window.matchMedia('(pointer: fine)').matches;
        let pointerTarget = { x: 0, y: 0 };
        let pointerCurrent = { x: 0, y: 0 };
        let strengthTarget = 0;

        function setPointerFromClient(clientX: number, clientY: number) {
          const rect = heroEl!.getBoundingClientRect();
          // Normalize to -1..1 with Y flipped so "up" on screen is +Y, to
          // match the plane's own UV orientation.
          pointerTarget = {
            x: ((clientX - rect.left) / rect.width) * 2 - 1,
            y: -(((clientY - rect.top) / rect.height) * 2 - 1),
          };
          strengthTarget = 1;
        }
        function handleMouseMove(e: MouseEvent) {
          setPointerFromClient(e.clientX, e.clientY);
        }
        function handleMouseLeave() {
          strengthTarget = 0;
        }
        function handleTouchMove(e: TouchEvent) {
          const touch = e.touches[0];
          if (touch) setPointerFromClient(touch.clientX, touch.clientY);
        }
        function handleTouchEnd() {
          strengthTarget = 0;
        }

        if (isFinePointer) {
          heroEl.addEventListener('mousemove', handleMouseMove);
          heroEl.addEventListener('mouseleave', handleMouseLeave);
        }
        heroEl.addEventListener('touchmove', handleTouchMove, { passive: true });
        heroEl.addEventListener('touchend', handleTouchEnd);

        // ---- visibility: pause rendering off-screen or in hidden tabs ----
        let isHeroVisible = true;
        let isTabVisible = document.visibilityState !== 'hidden';

        function applyRunState() {
          if (disposed || !renderer) return;
          const shouldRun = isHeroVisible && isTabVisible;
          renderer.setAnimationLoop(shouldRun ? animate : null);
        }

        const intersectionObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) isHeroVisible = entry.isIntersecting;
          applyRunState();
        });
        intersectionObserver.observe(heroEl);

        function handleVisibilityChange() {
          isTabVisible = document.visibilityState !== 'hidden';
          applyRunState();
        }
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // ---- render loop ----
        function animate() {
          pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * moltenConfig.motion.pointerLerp;
          pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * moltenConfig.motion.pointerLerp;
          uniforms.uPointer.value.set(pointerCurrent.x, pointerCurrent.y);

          const strengthLerp =
            strengthTarget > uniforms.uPointerStrength.value
              ? moltenConfig.motion.pointerStrengthRiseLerp
              : moltenConfig.motion.pointerStrengthDecayLerp;
          uniforms.uPointerStrength.value +=
            (strengthTarget - uniforms.uPointerStrength.value) * strengthLerp;

          uniforms.uDrift.value.x += moltenConfig.motion.driftSpeedX * 0.016;
          uniforms.uDrift.value.y += moltenConfig.motion.driftSpeedY * 0.016;

          renderer!.render(scene, camera);
        }

        await renderer.init();
        applyRunState();

        cleanupInner = () => {
          window.removeEventListener('resize', resize);
          document.removeEventListener('visibilitychange', handleVisibilityChange);
          intersectionObserver.disconnect();
          if (isFinePointer) {
            heroEl.removeEventListener('mousemove', handleMouseMove);
            heroEl.removeEventListener('mouseleave', handleMouseLeave);
          }
          heroEl.removeEventListener('touchmove', handleTouchMove);
          heroEl.removeEventListener('touchend', handleTouchEnd);
          material.dispose();
          geometry!.dispose();
        };
      } catch (err) {
        // WebGPU/WebGL setup failed outright (e.g. a context creation
        // failure not already covered by WebGPURenderer's own WebGL
        // fallback) — hide the canvas so the static .molten-surface CSS
        // gradient underneath reads as the intended background, never a
        // blank or broken layer.
        console.warn('MoltenHeroCanvas: GPU setup failed, falling back to static surface.', err);
        if (canvas) canvas.style.display = 'none';
      }
    })();

    return () => {
      disposed = true;
      cleanupInner?.();
      renderer?.setAnimationLoop(null);
      renderer?.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: -1,
        pointerEvents: 'none',
      }}
    />
  );
}
