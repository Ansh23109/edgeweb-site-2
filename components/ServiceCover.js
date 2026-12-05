// Branded, generated cover art for the services hub grid and service detail
// hero sections — same recipe as BlogCover (gradient + oversized faint
// serif initial + line icon), keyed by service name instead of a blog
// category. Pure CSS/SVG: no stock photography, no placeholder images.

import { iconFor } from '../lib/categoryIcons';

export default function ServiceCover({ name, variant = 'card' }) {
  const icon = iconFor(name);
  const initial = (name || '?').trim().charAt(0);

  return (
    <div className={`svc-cover svc-cover--${variant}`} aria-hidden="true">
      <span className="svc-cover-initial">{initial}</span>
      <div className="svc-cover-top">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="svc-cover-icon">
          {icon}
        </svg>
      </div>
    </div>
  );
}
