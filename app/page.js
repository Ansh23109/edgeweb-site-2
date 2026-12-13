import Script from 'next/script';
import Header from '../components/Header';
import MobileMenu from '../components/MobileMenu';
import Footer from '../components/Footer';
import StickyCtas from '../components/StickyCtas';
import DiscoveryModal from '../components/DiscoveryModal';
import ChromeEffects from '../components/ChromeEffects';
import HeroVortex from '../components/HeroVortex';
import Experience from '../components/experience/Experience';
import MoltenHeroGate from '../components/experience/molten/MoltenHeroGate';
import FireHeroGate from '../components/experience/fire/FireHeroGate';
import SnowFall from '../components/SnowFall';
import JsonLd from '../components/JsonLd';
import { readContent } from '../lib/content';
import { websiteSchema, faqSchema, HOME_FAQS } from '../lib/schema';
import { absoluteUrl, DEFAULT_OG_IMAGE } from '../lib/site';

export const metadata = {
  title: 'Custom Software & Web Development Company | EdgeWeb',
  description:
    'EdgeWeb has shipped 120+ custom software, web and automation systems for businesses in the USA, Europe, Australia & India since 2019. See the work.',
  alternates: { canonical: absoluteUrl('/') },
  keywords:
    'web development company, web development agency, website development company, website development services, web design company, software development company, IT services company, digital agency, web development USA, web development company Europe, web development company Australia, best SEO expert near me, digital marketing agency near me, web development company near me, app development company near me, best web development company in India, top software development company in India, hire web developers, affordable web design services, SEO company India, AI automation agency, web development company all states India',
  openGraph: {
    type: 'website',
    siteName: 'EdgeWeb',
    title: 'Custom Software & Web Development Company | EdgeWeb',
    description:
      '120+ delivered systems, 340+ automated workflows, one full-stack team — EdgeWeb builds custom websites, software and growth systems for businesses in the USA, Europe & Australia.',
    url: absoluteUrl('/'),
    locale: 'en_IN',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'EdgeWeb — IT solutions and digital engineering' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EdgeWeb | IT Solutions, Web & App Development, Automation',
    description:
      '120+ systems delivered, 340+ workflows automated — custom web and mobile applications, process automation and digital marketing, engineered as one system.',
    images: [DEFAULT_OG_IMAGE],
    site: '@edgewebco',
  },
};

const css = readContent('home/style.css');
const heroInnerHtml = readContent('home/hero-inner.html');
const mainHtml = readContent('home/main.html');
const script = readContent('home/script.js');

export default function HomePage() {
  return (
    <>
      <JsonLd data={[websiteSchema(), faqSchema(HOME_FAQS)]} />
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <ChromeEffects />
      <Header />
      <MobileMenu />

      <main id="top">
        <section className="hero">
          <MoltenHeroGate />
          <HeroVortex />
          <div className="hero-vignette" aria-hidden="true" />
          <FireHeroGate />
          <div className="wrap hero-inner" dangerouslySetInnerHTML={{ __html: heroInnerHtml }} />
          <SnowFall />
        </section>

        <div dangerouslySetInnerHTML={{ __html: mainHtml }} />
      </main>

      <Footer showGoodfirmsBadge />
      <StickyCtas />
      <DiscoveryModal />
      <Experience />

      <Script id="home-script" strategy="afterInteractive">
        {script}
      </Script>
    </>
  );
}
