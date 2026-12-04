import Script from 'next/script';
import Header from '../../../components/Header';
import MobileMenu from '../../../components/MobileMenu';
import Footer from '../../../components/Footer';
import StickyCtas from '../../../components/StickyCtas';
import DiscoveryModal from '../../../components/DiscoveryModal';
import ChromeEffects from '../../../components/ChromeEffects';
import HeroVortex from '../../../components/HeroVortex';
import JsonLd from '../../../components/JsonLd';
import { readContent } from '../../../lib/content';
import { breadcrumbSchema, faqSchema } from '../../../lib/schema';
import { absoluteUrl, DEFAULT_OG_IMAGE } from '../../../lib/site';

export const metadata = {
  title: 'Anand Wahane Case Study: Photographer Website | EdgeWeb',
  description:
    'How EdgeWeb built anandwahane.com — an editorial portfolio for a Mumbai fashion & advertising photographer, with a filterable gallery and six-step process.',
  alternates: { canonical: absoluteUrl('/case-studies/anand-wahane') },
  keywords:
    'photographer website development case study, portfolio website design, photography portfolio website, creative portfolio website development, website development company India',
  openGraph: {
    type: 'article',
    siteName: 'EdgeWeb',
    title: 'Anand Wahane Case Study: Photographer Website | EdgeWeb',
    description: 'An editorial portfolio, a filterable work gallery and a six-step process, built for Anand Wahane at anandwahane.com.',
    url: absoluteUrl('/case-studies/anand-wahane'),
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'EdgeWeb — Anand Wahane case study' }],
  },
  twitter: { card: 'summary_large_image', images: [DEFAULT_OG_IMAGE], site: '@edgewebco' },
};

const css = readContent('services-detail/style.css');
const heroInnerHtml = readContent('case-studies/anand-wahane/hero-inner.html');
const mainHtml = readContent('case-studies/anand-wahane/main.html');
const script = readContent('services-detail/script.js');

const FAQS = [
  { q: 'Is anandwahane.com a real, live client site?', a: 'Yes. Anand Wahane is a real EdgeWeb client, and the website is live today at anandwahane.com.' },
  { q: 'What did EdgeWeb build for Anand Wahane?', a: 'The website: an editorial hero design, a portfolio filterable across five categories, a six-step process walkthrough, a testimonials section, and direct call/email/social contact paths.' },
  { q: 'Can EdgeWeb build a similar portfolio site for a photographer, studio or creative business?', a: 'Yes — see our Web Development service, or book a free 1:1 call to talk through what you need.' },
];

export default function AnandWahaneCaseStudy() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Case Studies', path: '/case-studies' },
            { name: 'Anand Wahane', path: '/case-studies/anand-wahane' },
          ]),
          faqSchema(FAQS),
        ]}
      />
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <ChromeEffects />
      <Header />
      <MobileMenu />

      <main id="top">
        <section className="svc-detail-hero">
          <HeroVortex />
          <div className="hero-vignette" aria-hidden="true" />
          <div className="wrap" dangerouslySetInnerHTML={{ __html: heroInnerHtml }} />
        </section>

        <div dangerouslySetInnerHTML={{ __html: mainHtml }} />
      </main>

      <Footer />
      <StickyCtas />
      <DiscoveryModal />

      <Script id="anand-wahane-case-script" strategy="afterInteractive">
        {script}
      </Script>
    </>
  );
}
