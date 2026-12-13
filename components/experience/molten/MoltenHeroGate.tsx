'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const MoltenHeroCanvas = dynamic(() => import('./MoltenHeroCanvas'), { ssr: false });

/**
 * MoltenHeroGate
 * ---------------
 * The three.js + TSL bundle this hero material needs is ~230KB gzipped —
 * too much to let it compete with the homepage's critical-path JS for
 * `prefers-reduced-motion` visitors who will never see it rendered, or for
 * anyone during the hero's first paint. This gate checks the media query
 * client-side and only then triggers `next/dynamic`'s code-split import,
 * so the chunk is never fetched at all for reduced-motion visitors and is
 * fetched after hydration (not blocking it) for everyone else.
 */
export default function MoltenHeroGate() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) setEnabled(true);
  }, []);

  if (!enabled) return null;
  return <MoltenHeroCanvas />;
}
