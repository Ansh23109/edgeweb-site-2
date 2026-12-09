// Cover art for the services hub grid and service detail hero — a real
// stock photo per service (lib/categoryIcons.js), darkened and tinted with
// the site's own accent gradient in CSS so it reads as part of EdgeWeb
// rather than a bolted-on stock image, plus a small line-icon badge.

import { iconFor, imageFor } from '../lib/categoryIcons';

export default function ServiceCover({ name, variant = 'card' }) {
  const icon = iconFor(name);
  const image = imageFor(name);

  return (
    <div className={`svc-cover svc-cover--${variant}`}>
      <img
        src={image.src}
        alt={image.alt}
        className="svc-cover-photo"
        width="960"
        height="640"
        loading={variant === 'hero' ? 'eager' : 'lazy'}
        fetchPriority={variant === 'hero' ? 'high' : 'auto'}
      />
      <div className="svc-cover-tint" aria-hidden="true" />
      <span className="svc-cover-icon-badge" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="svc-cover-icon">
          {icon}
        </svg>
      </span>
    </div>
  );
}
