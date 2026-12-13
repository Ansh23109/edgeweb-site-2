import {
  InstancedMesh,
  CircleGeometry,
  MeshBasicMaterial,
  AdditiveBlending,
  Object3D,
  Color,
} from 'three/webgpu';
import type { FireConfig } from './fireConfig';

/**
 * createEmberSystem
 * ------------------
 * Rising spark particles. Deliberately NOT a GPU compute-shader particle
 * system — at the particle counts a decorative hero effect needs (tens,
 * not thousands), a CPU-simulated / GPU-rasterized InstancedMesh is far
 * lower-risk than hand-rolled WebGPU compute, and Three's own docs flag
 * that `Points` sizing is unreliable across the WebGPU/WebGL2 backends
 * this hero already has to support — `InstancedMesh` with a real
 * `CircleGeometry` sidesteps that entirely using only stable, long-
 * standing core Three.js APIs (instance matrices + instance colors), not
 * experimental TSL surface.
 *
 * Coordinates are in the same "hero-local, Y-up, origin at center" pixel
 * space the orthographic camera in FireHeroCanvas.tsx uses, so embers and
 * the pointer/catch hit-test can be compared directly without conversion.
 */

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 0..1
  lifeSpeed: number; // life gained per second
  radius: number;
  seed: number;
  catchable: boolean;
}

export function createEmberSystem(cfg: FireConfig, count: number) {
  const geometry = new CircleGeometry(1, 10);
  const material = new MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  const mesh = new InstancedMesh(geometry, material, count);
  const dummy = new Object3D();
  const tmpColor = new Color();

  const embers: Ember[] = [];
  let catchableIndex = -1;

  function spawn(e: Ember, width: number, height: number, nearBottom: boolean) {
    e.x = (Math.random() - 0.5) * width * 0.9;
    e.y = nearBottom ? -height / 2 + Math.random() * height * 0.08 : -height / 2;
    e.vx = (Math.random() - 0.5) * cfg.embers.driftAmplitude;
    e.vy = cfg.embers.baseSpeed + Math.random() * cfg.embers.speedVariance;
    e.life = 0;
    // Tuned so embers fade out within the lower half of the hero, rather
    // than traveling all the way up into the headline/subheading text.
    e.lifeSpeed = 0.34 + Math.random() * 0.16;
    e.radius = cfg.embers.baseRadius + Math.random() * cfg.embers.radiusVariance;
    e.seed = Math.random() * Math.PI * 2;
    e.catchable = false;
  }

  for (let i = 0; i < count; i++) {
    const e: Ember = { x: 0, y: 0, vx: 0, vy: 0, life: Math.random(), lifeSpeed: 0.2, radius: 2, seed: 0, catchable: false };
    spawn(e, 800, 400, false);
    e.life = Math.random(); // stagger initial lifetimes so they don't all pop at once
    embers.push(e);
  }

  function maybePromoteCatchable(nowMs: number, nextCatchableAt: { current: number }) {
    if (catchableIndex !== -1 || nowMs < nextCatchableAt.current) return;
    const candidate = Math.floor(Math.random() * embers.length);
    embers[candidate].catchable = true;
    embers[candidate].life = 0.1;
    catchableIndex = candidate;
    const [min, max] = cfg.embers.catchableIntervalMs;
    nextCatchableAt.current = nowMs + min + Math.random() * (max - min);
  }

  /**
   * Advances the simulation one frame. `pointer` is in the same centered
   * pixel space as embers, or null when the pointer isn't engaged.
   * Returns whether the catchable ember was just caught this frame, so
   * the caller can award the heat-meter bonus and trigger a burst.
   */
  function update(params: {
    dt: number;
    width: number;
    height: number;
    heat: number;
    pointer: { x: number; y: number } | null;
    pointerActive: boolean;
    nowMs: number;
    nextCatchableAt: { current: number };
  }) {
    const { dt, width, height, heat, pointer, pointerActive, nowMs, nextCatchableAt } = params;
    let caught = false;

    maybePromoteCatchable(nowMs, nextCatchableAt);

    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.life += e.lifeSpeed * dt;

      if (e.catchable && pointerActive && pointer) {
        const dx = e.x - pointer.x;
        const dy = e.y - pointer.y;
        if (Math.sqrt(dx * dx + dy * dy) < cfg.embers.catchableHitRadiusPx) {
          caught = true;
          e.life = 1; // force respawn below
        }
      }

      if (e.life >= 1 || e.y > height / 2 + 20) {
        if (i === catchableIndex) catchableIndex = -1;
        spawn(e, width, height, true);
        continue;
      }

      e.x += e.vx * dt + Math.sin(e.seed + nowMs * 0.001) * 6 * dt;
      e.y += (e.vy + heat * 40) * dt;

      const isCatchable = e.catchable;
      const baseScale = isCatchable ? cfg.embers.catchableRadius : e.radius;
      const fadeIn = Math.min(e.life / 0.08, 1);
      const fadeOut = 1 - Math.max((e.life - 0.75) / 0.25, 0);
      const brightness = Math.max(fadeIn * fadeOut, 0);
      const pulse = isCatchable ? 0.85 + Math.sin(nowMs * 0.006 + e.seed) * 0.15 : 1;

      dummy.position.set(e.x, e.y, 0);
      dummy.scale.setScalar(baseScale * pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (isCatchable) {
        tmpColor.set(fireColorCatchable).multiplyScalar(brightness * 1.2);
      } else {
        tmpColor.set(fireColorEmber).multiplyScalar(brightness);
      }
      mesh.setColorAt(i, tmpColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    return { caught };
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return { mesh, update, dispose };
}

const fireColorEmber = 0xfff2d9;
const fireColorCatchable = 0xffcf6b;
