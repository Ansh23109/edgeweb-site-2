import Script from 'next/script';
import Header from '../../../components/Header';
import MobileMenu from '../../../components/MobileMenu';
import Footer from '../../../components/Footer';
import StickyCtas from '../../../components/StickyCtas';
import DiscoveryModal from '../../../components/DiscoveryModal';
import ChromeEffects from '../../../components/ChromeEffects';
import HeroVortex from '../../../components/HeroVortex';
import ServiceCover from '../../../components/ServiceCover';
import JsonLd from '../../../components/JsonLd';
import { readContent } from '../../../lib/content';
import { breadcrumbSchema, serviceSchema, faqSchema } from '../../../lib/schema';
import { getServicePage, absoluteUrl, DEFAULT_OG_IMAGE } from '../../../lib/site';

const SLUG = 'consulting';
const svc = getServicePage(SLUG);

export const metadata = {
  title: svc.title,
  description: svc.description,
  alternates: { canonical: absoluteUrl(`/services/${SLUG}`) },
  keywords: svc.keywords,
  openGraph: {
    type: 'website',
    siteName: 'EdgeWeb',
    title: svc.title,
    description: svc.description,
    url: absoluteUrl(`/services/${SLUG}`),
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: `EdgeWeb ${svc.name}` }],
  },
  twitter: { card: 'summary_large_image', images: [DEFAULT_OG_IMAGE], site: '@edgewebco' },
};

const css = readContent('services-detail/style.css');
const heroInnerHtml = readContent(`services-detail/${SLUG}/hero-inner.html`);
const mainHtml = readContent(`services-detail/${SLUG}/main.html`);
const script = readContent('services-detail/script.js');

const FAQS = [
  { q: 'Is this the same as hiring EdgeWeb to build something?', a: "No. Consulting is independent advice — an audit, a roadmap, a build-vs-buy call — with no obligation to also hire us for the build. Plenty of engagements end with a plan you hand to your own team or another vendor." },
  { q: 'How long does a consulting engagement take?', a: 'Most audits and roadmaps run 1 to 4 weeks depending on how much of your stack and team we need to review. Ongoing fractional-CTO style arrangements run longer, on a retainer.' },
  { q: "We don't have a technical person in-house — is that a problem?", a: "That's usually exactly why this engagement exists. Part of the job is translating the technical reality into decisions a non-technical founder or ops lead can actually make." },
  { q: 'What do you need from us to get started?', a: 'Access to whoever actually knows how the current systems work (even informally), and an honest account of what decision you\'re actually trying to make.' },
  { q: 'Do you work as a technology consulting agency outside India — Europe, France, Australia, the USA?', a: 'Yes. EdgeWeb delivers technology consulting remote-first for businesses across India, Europe (including France), Australia and the USA, on scheduled calls inside your working hours.' },
];

export default function ConsultingPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: svc.name, path: `/services/${SLUG}` }]),
          serviceSchema(svc),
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
          <div className="wrap"><ServiceCover name={svc.name} variant="hero" /></div>
        </section>

        <div dangerouslySetInnerHTML={{ __html: mainHtml }} />
      </main>

      <Footer />
      <StickyCtas />
      <DiscoveryModal />

      <Script id="svc-consulting-script" strategy="afterInteractive">
        {script}
      </Script>
    </>
  );
}
