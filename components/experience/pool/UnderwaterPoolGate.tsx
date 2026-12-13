'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const UnderwaterPoolCanvas = dynamic(() => import('./UnderwaterPoolCanvas'), { ssr: false });

/**
 * Unlike MoltenHeroGate, this does NOT skip loading under
 * prefers-reduced-motion — the brief calls for a still (non-animated)
 * frame rather than nothing, and UnderwaterPoolCanvas itself decides
 * animate-vs-still internally. This gate only defers the WebGL chunk
 * until after hydration so it never competes with the homepage's
 * critical-path JS.
 */
export default function UnderwaterPoolGate() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  return <UnderwaterPoolCanvas />;
}
