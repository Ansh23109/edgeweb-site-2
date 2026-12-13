'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const FireHeroCanvas = dynamic(() => import('./FireHeroCanvas'), { ssr: false });

/**
 * FireHeroGate
 * -------------
 * Same code-split + prefers-reduced-motion gating pattern as
 * MoltenHeroGate.tsx: the fire overlay's JS chunk is only fetched for
 * visitors who will actually see it animate, and never competes with the
 * hero's critical-path JS during first paint.
 */
export default function FireHeroGate() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) setEnabled(true);
  }, []);

  if (!enabled) return null;
  return <FireHeroCanvas />;
}
