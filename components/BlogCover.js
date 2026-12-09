// Cover art for blog cards and post heroes — a real stock photo per
// category (lib/categoryIcons.js), darkened and tinted with the site's own
// accent gradient in CSS so it reads as part of EdgeWeb rather than a
// bolted-on stock image, plus a small line-icon badge for the category.

import { iconFor, imageFor } from '../lib/categoryIcons';

export default function BlogCover({ category, variant = 'card', image: imageOverride }) {
  const icon = iconFor(category);
  const image = imageOverride || imageFor(category);

  return (
    <div className={`post-cover post-cover--${variant}`}>
      <img
        src={image.src}
        alt={image.alt}
        className="cover-photo"
        width="960"
        height="640"
        loading={variant === 'hero' ? 'eager' : 'lazy'}
        fetchPriority={variant === 'hero' ? 'high' : 'auto'}
      />
      <div className="cover-tint" aria-hidden="true" />
      <span className="cover-icon-badge" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="cover-icon">
          {icon}
        </svg>
      </span>
    </div>
  );
}
