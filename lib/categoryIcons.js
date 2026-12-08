// Shared line-icon set for generated cover art (BlogCover, ServiceCover).
// Keyed by category/service display name. Pure SVG path data — no images.

export const CATEGORY_ICONS = {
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
  'Web Development': <path d="M9 8l-5 4 5 4M15 8l5 4-5 4" />,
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
  // Service-only categories (no blog equivalent):
  'Custom Software': (
    <>
      <rect x="4" y="3" width="16" height="6" rx="1.5" />
      <rect x="4" y="11" width="16" height="6" rx="1.5" />
      <path d="M7.5 6h.01M7.5 14h.01" />
      <path d="M4 20h16" />
    </>
  ),
  'Low-Code / No-Code': (
    <>
      <rect x="2.5" y="8" width="19" height="8" rx="4" />
      <circle cx="16" cy="12" r="2.6" />
    </>
  ),
  Consulting: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.3 8.7l-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1z" />
    </>
  ),
};

// Service names differ slightly in casing/phrasing from blog categories —
// map SERVICE_PAGES `name` values that don't exactly match a key above.
export const SERVICE_NAME_ALIASES = {
  'Branding & UI/UX': 'Branding & Design',
  'Digital Marketing': 'SEO & Marketing',
  'Technology Consulting': 'Consulting',
};

export function iconFor(name) {
  return CATEGORY_ICONS[name] || CATEGORY_ICONS[SERVICE_NAME_ALIASES[name]] || CATEGORY_ICONS['Custom Solutions'];
}

// Real stock photography (CC0, stocksnap.io), one per category/service — used
// as the cover photo behind the icon badge on blog cards/heroes and service
// cards/heroes. Each gets a brand-tinted dark overlay in CSS so a bright
// stock photo still reads as part of this site, not a bolted-on stock image.
export const CATEGORY_IMAGES = {
  'Planning & Budget': { src: '/images/covers/planning-budget.jpg', alt: 'Budget planning notebook next to a calculator' },
  Operations: { src: '/images/covers/operations.jpg', alt: 'Two people reviewing notes together at a table' },
  'Hiring & Vendors': { src: '/images/covers/hiring-vendors.jpg', alt: 'Handshake between two business partners' },
  'Web Development': { src: '/images/covers/web-development.jpg', alt: 'Code editor showing a website build in progress' },
  'SEO & Marketing': { src: '/images/covers/seo-marketing.jpg', alt: 'Website traffic analytics shown on a laptop screen' },
  'App Development': { src: '/images/covers/app-development.jpg', alt: 'Calendar app interface shown on a tablet screen' },
  'AI & Automation': { src: '/images/covers/ai-automation.jpg', alt: 'Close-up of a computer processor seated on a circuit board' },
  'Branding & Design': { src: '/images/covers/branding-design.jpg', alt: 'UI wireframe sketches in a design notebook' },
  'Custom Solutions': { src: '/images/covers/custom-solutions.jpg', alt: 'Overhead view of a minimal desk workstation' },
  // Service-only categories (no blog equivalent):
  'Custom Software': { src: '/images/covers/custom-software.jpg', alt: 'Macro close-up of a circuit board' },
  'Low-Code / No-Code': { src: '/images/covers/low-code-no-code.jpg', alt: 'Blurred lines of code on a computer screen' },
  Consulting: { src: '/images/covers/consulting.jpg', alt: 'A consultant writing goals on a whiteboard during a strategy session' },
};

export function imageFor(name) {
  return CATEGORY_IMAGES[name] || CATEGORY_IMAGES[SERVICE_NAME_ALIASES[name]] || CATEGORY_IMAGES['Custom Solutions'];
}
