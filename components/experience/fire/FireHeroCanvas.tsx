'use client';

import { useEffect, useRef } from 'react';
import { WebGPURenderer, Scene, OrthographicCamera, Mesh, PlaneGeometry } from 'three/webgpu';
import { fireConfig } from './fireConfig';
import { buildFireMaterial } from './fireMaterial';
import { createEmberSystem } from './embers';

/**
 * FireHeroCanvas
 * ---------------
 * The interactive fire overlay, scoped to the hero section only, per your
 * request: an independent WebGPURenderer canvas (same auto-WebGL2-fallback
 * pattern as the Molten Signal hero material in MoltenHeroCanvas.tsx) and
 * a lightweight DOM heat-meter, both inert under `prefers-reduced-motion`
 * via the FireHeroGate that mounts this component.
 *
 * Kept as a SECOND renderer/canvas rather than folded into the molten
 * one: two lightweight WebGPU/WebGL2 contexts on one page is a well-worn
 * pattern (this hero already runs three independent canvases — the 2D
 * HeroVortex, Molten's WebGPU plate, and now this one) and keeps each
 * effect's fallback/failure handling independent — if this one's GPU
 * setup fails, the molten material and the rest of the hero are
 * unaffected, and vice versa.
 *
 * Layering: positioned between the hero-vignette (z-index 1) and the real
 * hero copy (z-index 2/3+) — see app/page.js — so flames and embers never
 * sit on top of the headline, buttons or stats panel regardless of how
 * bright the additive blending gets. Text legibility is guaranteed by
 * stacking order here, not by a blend-mode trick.
 */
export default function FireHeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const meterFillRef = useRef<HTMLDivElement | null>(null);
  const meterRootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const heroEl = canvas.parentElement;
    if (!heroEl) return;

    let disposed = false;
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

        const { material, uniforms } = buildFireMaterial(fireConfig);
        geometry = new PlaneGeometry(1, 1, 1, 1);
        const flamePlane = new Mesh(geometry, material);
        scene.add(flamePlane);

        let width = 0;
        let height = 0;
        // Bonfire center in the same "centered pixel, Y-up" space the
        // camera/embers use — recomputed on every resize.
        let bonfireCenter = { x: 0, y: 0 };
        const isMobile = () => width < fireConfig.embers.mobileBreakpointPx;

        const emberCount = window.innerWidth < fireConfig.embers.mobileBreakpointPx
          ? fireConfig.embers.countMobile
          : fireConfig.embers.countDesktop;
        const emberSystem = createEmberSystem(fireConfig, emberCount);
        scene.add(emberSystem.mesh);

        function resize() {
          const rect = heroEl!.getBoundingClientRect();
          width = Math.max(rect.width, 1);
          height = Math.max(rect.height, 1);

          camera.left = -width / 2;
          camera.right = width / 2;
          camera.top = height / 2;
          camera.bottom = -height / 2;
          camera.updateProjectionMatrix();

          flamePlane.scale.set(width, height, 1);
          uniforms.uResolution.value.set(width, height);

          bonfireCenter = {
            x: (fireConfig.bonfire.centerXFrac - 0.5) * width,
            y: -height / 2 + fireConfig.bonfire.centerYFrac * height,
          };

          const dpr = Math.min(
            window.devicePixelRatio || 1,
            isMobile() ? fireConfig.quality.maxDprMobile : fireConfig.quality.maxDprDesktop
          );
          renderer!.setPixelRatio(dpr);
          renderer!.setSize(width, height, false);
          canvas!.style.width = `${width}px`;
          canvas!.style.height = `${height}px`;
        }

        resize();
        window.addEventListener('resize', resize);

        // Pointer tracked in centered pixel space (origin at hero center,
        // Y-up) — the same space embers and the bonfire center use, and
        // the wind lean below derives from the offset between this and
        // bonfireCenter rather than a separate uv-space reading.
        const isFinePointer = window.matchMedia('(pointer: fine)').matches;
        let pointerCentered: { x: number; y: number } | null = null;
        let pointerActive = false;
        let lastClientX = 0;
        let lastClientY = 0;
        let lastMoveTime = performance.now();

        function setPointerFromClient(clientX: number, clientY: number) {
          const rect = heroEl!.getBoundingClientRect();
          const now = performance.now();
          const dt = Math.max((now - lastMoveTime) / 1000, 0.001);
          const dx = clientX - lastClientX;
          const dy = clientY - lastClientY;
          const speed = Math.sqrt(dx * dx + dy * dy) / dt; // px/sec

          pointerCentered = {
            x: clientX - rect.left - width / 2,
            y: -(clientY - rect.top - height / 2),
          };
          pointerActive = true;

          gustTarget += speed * fireConfig.motion.gustGain;
          heat = Math.min(
            heat + Math.min(speed, 2000) * fireConfig.heat.riseFromPointerPxPerFrame,
            fireConfig.heat.max
          );

          lastClientX = clientX;
          lastClientY = clientY;
          lastMoveTime = now;
        }

        function handleMouseMove(e: MouseEvent) {
          setPointerFromClient(e.clientX, e.clientY);
        }
        function handleMouseLeave() {
          pointerActive = false;
        }
        function handleTouchMove(e: TouchEvent) {
          const touch = e.touches[0];
          if (touch) setPointerFromClient(touch.clientX, touch.clientY);
        }
        function handleTouchEnd() {
          pointerActive = false;
        }
        function handleClick(e: MouseEvent) {
          const rect = heroEl!.getBoundingClientRect();
          const clickCentered = {
            x: e.clientX - rect.left - width / 2,
            y: -(e.clientY - rect.top - height / 2),
          };
          const distToBonfire = Math.hypot(
            clickCentered.x - bonfireCenter.x,
            clickCentered.y - bonfireCenter.y
          );
          // Only stoke when the click actually lands near the bonfire —
          // otherwise a click on, say, the CTA buttons would pop a flare
          // visibly detached from the fire itself.
          if (distToBonfire > fireConfig.bonfire.radiusPxX * 2.2) return;

          stokeTarget = {
            x: (e.clientX - rect.left) / rect.width,
            y: 1 - (e.clientY - rect.top) / rect.height,
          };
          stokeStrength = 1;
          heat = Math.min(heat + fireConfig.heat.riseFromStoke, fireConfig.heat.max);
        }

        if (isFinePointer) {
          heroEl.addEventListener('mousemove', handleMouseMove);
          heroEl.addEventListener('mouseleave', handleMouseLeave);
        }
        heroEl.addEventListener('touchmove', handleTouchMove, { passive: true });
        heroEl.addEventListener('touchend', handleTouchEnd);
        heroEl.addEventListener('click', handleClick);

        // ---- mutable sim state ----
        let gustTarget = 0;
        let gustCurrent = 0;
        let stokeTarget = { x: 0.5, y: 0.2 };
        let stokeStrength = 0;
        let heat = 0;
        const nextCatchableAt = { current: performance.now() + 3000 };
        let lastFrameTime = performance.now();

        // ---- visibility: pause off-screen or in hidden tabs ----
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
          const now = performance.now();
          const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
          lastFrameTime = now;

          gustCurrent += (gustTarget - gustCurrent) * 0.2;
          gustTarget *= fireConfig.motion.gustDecay;

          stokeStrength *= Math.pow(fireConfig.motion.stokeDecayPerSecond, dt * 60);
          heat = Math.max(heat - fireConfig.heat.decayPerFrame, 0);

          // Lean is driven by the pointer's horizontal offset from the
          // bonfire itself (not its absolute hero position), so it's
          // strongest near the fire and fades out the further away the
          // pointer wanders — matches "flames lean away from the cursor"
          // reading naturally for a small, localized fire rather than a
          // full-width band.
          const windRangePx = 260;
          const windX = pointerCentered
            ? Math.max(-1, Math.min(1, (pointerCentered.x - bonfireCenter.x) / windRangePx))
            : 0;
          uniforms.uWind.value.set(windX, 0);
          uniforms.uGust.value = gustCurrent;
          uniforms.uStoke.value.set(stokeTarget.x, stokeTarget.y, stokeStrength);
          uniforms.uHeat.value = heat;

          const { caught } = emberSystem.update({
            dt,
            bonfireCenter,
            heat,
            pointer: pointerCentered,
            pointerActive,
            nowMs: now,
            nextCatchableAt,
          });
          if (caught) {
            heat = Math.min(heat + fireConfig.heat.riseFromCatch, fireConfig.heat.max);
          }

          if (meterFillRef.current) {
            meterFillRef.current.style.width = `${Math.round(heat * 100)}%`;
            meterFillRef.current.style.background =
              heat > 0.75
                ? 'linear-gradient(90deg, #ffd166, #cfe8ff)'
                : 'linear-gradient(90deg, #ff6a00, #ffd166)';
          }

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
          heroEl.removeEventListener('click', handleClick);
          material.dispose();
          geometry!.dispose();
          emberSystem.dispose();
        };
      } catch (err) {
        console.warn('FireHeroCanvas: GPU setup failed, hiding fire overlay.', err);
        if (canvas) canvas.style.display = 'none';
        if (meterRootRef.current) meterRootRef.current.style.display = 'none';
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
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none' }}
      />
      <div
        ref={meterRootRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 24,
          bottom: 24,
          zIndex: 1,
          width: 120,
          padding: '6px 10px',
          borderRadius: 100,
          background: 'rgba(20, 18, 22, 0.35)',
          border: '1px solid rgba(232, 220, 210, 0.18)',
          backdropFilter: 'blur(8px)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            height: 4,
            borderRadius: 100,
            background: 'rgba(245, 241, 236, 0.12)',
            overflow: 'hidden',
          }}
        >
          <div
            ref={meterFillRef}
            style={{
              height: '100%',
              width: '0%',
              borderRadius: 100,
              background: 'linear-gradient(90deg, #ff6a00, #ffd166)',
              transition: 'background 0.6s ease',
            }}
          />
        </div>
      </div>
    </>
  );
}
