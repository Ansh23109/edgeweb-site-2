'use client';

import Footer from './Footer';
import UnderwaterPoolGate from './experience/pool/UnderwaterPoolGate';
import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY, CONTACT_PHONE_E164 } from '../lib/site';

/**
 * Homepage-only footer treatment: an "underwater pool" WebGL CTA band
 * (headline painted on a tile floor, caustics, pointer ripples) sitting
 * above the site's real, unmodified Footer. Scoped to the homepage only —
 * every other page keeps plain <Footer /> so this effect's cost (and risk)
 * doesn't spread across all 54 routes.
 */
export default function UnderwaterFooter(props: { showGoodfirmsBadge?: boolean }) {
  function handleEmailClick(e: React.MouseEvent<HTMLAnchorElement>) {
    window.dispatchEvent(
      new CustomEvent('pool-ripple', {
        detail: { clientX: e.clientX, clientY: e.clientY, strength: 2.4 },
      })
    );
  }

  return (
    <>
      <section className="pool-band" aria-label="Contact EdgeWeb">
        <h2 className="pool-headline sr-only">Let&apos;s build something</h2>
        <UnderwaterPoolGate />
        <div className="pool-overlay">
          <p className="pool-contact">
            <a href={`mailto:${CONTACT_EMAIL}`} onClick={handleEmailClick}>
              {CONTACT_EMAIL}
            </a>
            <span aria-hidden="true"> · </span>
            <a href={`tel:${CONTACT_PHONE_E164}`}>{CONTACT_PHONE_DISPLAY}</a>
          </p>
        </div>
      </section>
      <Footer {...props} />
    </>
  );
}
