// Branded, generated cover art for blog cards and post heroes — a gradient
// field, an oversized faint display-type initial, and a line icon per
// category. No stock photography and no placeholder images: every pixel is
// CSS/SVG, drawn from the same palette as the rest of the site.

const ICONS = {
  'Planning & Budget': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v9l6.36 6.36" />
    </>
  ),
  Operations: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
    </>
  ),
  'Hiring & Vendors': (
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="17.5" cy="9.5" r="2.3" />
      <path d="M3.2 20c.4-3.2 2.9-5.6 5.8-5.6s5.4 2.4 5.8 5.6M15 14.6c2.5.4 4.4 2.5 4.8 5.1" />
    </>
  ),
  'Web Development': (
    <>
      <path d="M9 8l-5 4 5 4M15 8l5 4-5 4" />
    </>
  ),
  'SEO & Marketing': (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="M14.5 14.5L20 20M6.5 10.5l1.8-1.8 1.8 1.4 2.7-3.1" />
    </>
  ),
  'App Development': (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  'AI & Automation': <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />,
  'Branding & Design': (
    <>
      <path d="M3 21l3.3-.9 10.8-10.8-2.4-2.4L3.9 17.7 3 21z" />
      <path d="M13.6 8.4l2.4 2.4" />
    </>
  ),
  'Custom Solutions': (
    <>
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.2" />
    </>
  ),
};

export default function BlogCover({ category, variant = 'card' }) {
  const icon = ICONS[category] || ICONS['Custom Solutions'];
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
