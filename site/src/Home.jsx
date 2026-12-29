import React from 'react';
import { RaceFuelsSection } from './RaceFuels.jsx';

import { requestLink, emailLink, inbox } from './site.mjs';
import { Prototype } from './ShopGallery.jsx';

const Arrow = ({ diagonal = false }) => <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d={diagonal ? 'M6 18 18 6M6 6h12v12' : 'M4 12h15m-6-6 6 6-6 6'} /></svg>;
const services = [
  ['Hub dyno tuning', 'Bolt directly to the hubs for steady-state testing and controlled sweeps, even when tire traction is a limiting factor.', 'Request hub tuning', requestLink(0)],
  ['AWD chassis dyno tuning', 'Run your all-wheel-drive vehicle on our Mustang MD500. Tell us about your drivetrain so we can confirm fit and scheduling.', 'Request AWD tuning', requestLink(1)],
  ['Remote tuning', 'Send us your setup and ECU details. We’ll confirm software compatibility and walk through the logs and revisions with you.', 'Request remote tuning', requestLink(2)],
  ['Airflow development', 'Compare intake and exhaust flow on the SuperFlow SF-600 to see where a cylinder head or port change makes a difference.', 'Explore airflow services', '/services#airflow'],
];
const steps = [
  ['Tell us about the build', 'Your vehicle, modifications, intended use, and what you want to improve.'],
  ['Choose the approach', 'Discuss the right service and what needs to be ready before work begins.'],
  ['Test and calibrate', 'Evaluate the combination and use the available data to guide changes.'],
  ['Review the result', 'Talk through the findings and the next steps for your setup.'],
];

export function ProductsSection({ standalone = true }) {
  const products = [
    ['EFItrix Track Package', 'Calibration, logging, and iteration support for track-focused builds.'],
    ['Fuel System Upgrades', 'Injectors, pumps, and supporting hardware for high-power setups.'],
    ['Electronics & Sensors', 'Widebands, pressure sensors, and monitoring solutions.'],
  ];
  return <section className={`section products-section${standalone ? ' products-page' : ''}`} id="new-products" aria-labelledby="products-title"><div className="shell"><div className="section-heading"><div><p className="eyebrow">Parts / packages / support</p>{standalone ? <h1 id="products-title">New Products</h1> : <h2 id="products-title">New Products</h2>}</div><p className="section-intro">Planning a parts change? Ask us how it fits your build before you order.</p></div><Prototype standalone={standalone} /><div className="product-grid">{products.map(([title, description]) => <article className="product-card" key={title}><h3>{title}</h3><p>{description}</p><a className="text-link" aria-label={`Ask about ${title}`} href={emailLink(title + ' inquiry')}>Ask about this option <Arrow diagonal /></a></article>)}</div><p className="products-status">Contact us to confirm fitment, pricing, and availability.</p></div></section>;
}

export default function Home() {
  const hero = new URLSearchParams(window.location.search).get('hero');
  const showPair = hero === 'pair';
  const overlay = !showPair && hero !== 'split';
  const photo = showPair ? '/shop/viper-c7-z06.jpg' : '/shop/viper-gt500-c7-z06.jpg';
  return <>
      <section className={overlay ? 'hero hero-overlay' : 'hero'} aria-labelledby="hero-title">
        <div className="hero-grid" aria-hidden="true" />
        <div className="shell hero-content">
          <p className="eyebrow"><span /> EFItrix / Germansville, Pennsylvania</p>
          <h1 id="hero-title">Precision tuning.<br /><em>Backed by<br className="desktop-break" /> real data.</em></h1>
          <div className="hero-photo" style={overlay ? { '--scene': `url("${photo}")` } : undefined}>
            <img className="hero-image" width="1921" height="819"
              src={photo}
              alt={showPair
                ? 'Composite of a black Gen 5 Viper and electric blue C7 Corvette Z06 with the Z07 package angled nose to nose'
                : 'Composite of an orange 2020 Shelby GT500 flanked by a black special edition Gen 5 Viper and an electric blue C7 Corvette Z06 with the Z07 package'} />
          </div>
          <p className="hero-description">Hub and AWD chassis dyno tuning in Germansville, PA. Remote calibration and airflow development for street and competition builds.</p>
          <div className="hero-actions"><a className="button primary" href="/request-tune">Request a tune <Arrow diagonal /></a><a className="text-link" href="#services">Explore our services <Arrow /></a></div>
          <p className="hero-location">IN THE SHOP & REMOTELY <span>•</span> STREET / TRACK / COMPETITION</p>
        </div>
        <div className="hero-foot shell"><span>PROFESSIONAL TUNING & AIRFLOW RESEARCH</span><a href="#services">Discover EFItrix <span aria-hidden="true">↓</span></a></div>
      </section>

      <section className="section services-section" id="services" aria-labelledby="services-title">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow">01 / What we do</p><h2 id="services-title">Built around<br />your combination.</h2></div><p className="section-intro">Choose a service below or compare all of our <a className="inline-action" href="/services">tuning and shop services</a>.</p></div>
          <div className="service-grid">{services.map(([title, text, action, href], i) =>
            <article className="service-card" key={title}>
              <div className="card-top"><span className="number">0{i + 1}</span><span className="service-mark" aria-hidden="true">///</span></div>
              <h3>{title}</h3><p>{text}</p>
              <div className="service-bottom"><a className="text-link" href={href}>{action}<Arrow diagonal /></a></div>
            </article>)}</div>
        </div>
      </section>

      <section className="section work-section" id="our-work" aria-labelledby="work-title">
        <div className="shell work-intro">
          <div><p className="eyebrow">02 / Our work</p><h2 id="work-title">What changed<br />between runs?</h2></div>
          <div><p>When a car falls off at the top of a pull, the peak power number tells only part of the story. We compare engine speed, fuel pressure, lambda and boost to see where the runs diverge.</p>
          <a className="text-link" href="/our-work">See customer cars and shop work <Arrow /></a></div>
        </div>
      </section>

      <section className="section about-section" id="about" aria-labelledby="about-title"><div className="shell about-grid">
        <div className="portrait-panel" aria-hidden="true"><div className="portrait-monogram">RW<span>EFItrix</span></div></div>
        <div className="about-copy"><p className="eyebrow">03 / The person behind the calibration</p><h2 id="about-title">Your build deserves<br />a conversation.</h2><p>EFItrix is led by Ryan Wilson, Owner / Lead Calibrator. The starting point is understanding your combination, how the vehicle is used, and what you want to improve.</p><p>From the calibration to the airflow behind it, the goal is to consider the engine as a complete system.</p><div className="signature"><span>Ryan Wilson</span><small>OWNER / LEAD CALIBRATOR</small></div><a className="text-link" href="/about">More about EFItrix <Arrow /></a></div>
      </div></section>

      <section className="section process-section" aria-labelledby="process-title"><div className="shell"><div className="section-heading"><div><p className="eyebrow">04 / Getting started</p><h2 id="process-title">A clear path forward.</h2></div><p className="section-intro">From the first conversation to reviewing your results, here’s what to expect.</p></div><ol className="process-grid">{steps.map(([title, text], index) => <li key={title}><span className="process-number">0{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol></div></section>

      <ProductsSection standalone={false} />
      <RaceFuelsSection />

      <section className="contact-section" id="contact" aria-labelledby="contact-title"><div className="shell contact-grid"><div><p className="eyebrow">Let’s get into the details</p><h2 id="contact-title">What are<br />you building?</h2><p>Tell us about your vehicle and where you want to take it.</p></div><div className="contact-actions"><a className="button primary" href="/request-tune">Request a tune <Arrow diagonal /></a><a className="contact-email" href={emailLink("EFItrix build inquiry")}>{inbox.general}</a><a className="contact-phone" href="tel:+14846331483">484-633-1483</a><span>Germansville, Pennsylvania</span></div></div></section>


  </>;
}
