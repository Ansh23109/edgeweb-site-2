// Branded, generated cover art for blog cards and post heroes — a gradient
// field, an oversized faint display-type initial, and a line icon per
// category. No stock photography and no placeholder images: every pixel is
// CSS/SVG, drawn from the same palette as the rest of the site.

import { iconFor } from '../lib/categoryIcons';

export default function BlogCover({ category, variant = 'card' }) {
  const icon = iconFor(category);
  const initial = (category || '?').trim().charAt(0);

  return (
    <div className={`post-cover post-cover--${variant}`} aria-hidden="true">
      <span className="post-cover-initial">{initial}</span>
      <div className="post-cover-top">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="cover-icon">
          {icon}
        </svg>
        <span className="cover-cat">{category}</span>
      </div>
    </div>
  );
}
