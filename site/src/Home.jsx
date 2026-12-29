import React, { useState } from 'react';
import { RaceFuelsSection, VPPage } from './RaceFuels.jsx';

const Arrow = ({ diagonal = false }) => <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d={diagonal ? 'M6 18 18 6M6 6h12v12' : 'M4 12h15m-6-6 6 6-6 6'} /></svg>;
const services = [
  { number: '01', title: 'Hub dyno tuning', text: 'Evaluate your combination under load. Refine the calibration with controlled testing and a clear view of how the engine responds.', detail: 'Controlled testing. Informed changes.', href: '/services' },
  { number: '02', title: 'Remote tuning', text: 'Calibration support beyond the shop. Start with your vehicle details, review the datalogs, and work through changes together.', detail: 'Your setup. Your data. Your calibration.', href: '/request-tune' },
  { number: '03', title: 'Airflow development', text: 'Look beyond the calibration. Explore the cylinder head, induction system, and airflow characteristics behind your engine combination.', detail: 'A closer look at the complete combination.', href: '/services' },
];
const steps = [
  ['Tell us about the build', 'Your vehicle, modifications, intended use, and what you want to improve.'],
  ['Choose the approach', 'Discuss the right service and what needs to be ready before work begins.'],
  ['Test and calibrate', 'Evaluate the combination and use the available data to guide changes.'],
  ['Review the result', 'Talk through the findings and the next steps for your setup.'],
];

function ProductsSection({ standalone = false }) {
  const products = [
    ['EFItrix Track Package', 'Calibration, logging, and iteration support for track-focused builds.'],
    ['Fuel System Upgrades', 'Injectors, pumps, and supporting hardware for high-power setups.'],
    ['Electronics & Sensors', 'Widebands, pressure sensors, and monitoring solutions.'],
  ];
  return <section className={`section products-section${standalone ? ' products-page' : ''}`} id="new-products" aria-labelledby="products-title"><div className="shell"><div className="section-heading"><div><p className="eyebrow">Parts / packages / support</p>{standalone ? <h1 id="products-title">New Products</h1> : <h2 id="products-title">New Products</h2>}</div><p className="section-intro">Curated parts, packages, and support options that fit how EFItrix builds and tunes cars.</p></div><div className="product-grid">{products.map(([title, description]) => <article className="product-card" key={title}><h3>{title}</h3><p>{description}</p><a className="text-link" href={`mailto:ryan@efitrix.com?subject=${encodeURIComponent(title + ' inquiry')}`}>Ask about this option <Arrow diagonal /></a></article>)}</div><p className="products-status">Product specifications, pricing, and availability are still to be confirmed.</p></div></section>;
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tuningOpen, setTuningOpen] = useState(false);
  const [fuelsOpen, setFuelsOpen] = useState(false);
  const productsOnly = window.location.pathname === '/new-products';
  const vpOnly = window.location.pathname === '/race-fuels/vp';
  const closeMenu = () => { setMenuOpen(false); setTuningOpen(false); setFuelsOpen(false); };
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="preview-strip"><div className="shell"><span><i /> Homepage design preview</span><span>Original imagery & project details to follow</span></div></div>
    <header className="site-header">
      <div className="shell header-inner">
        <a href="/" className="brand" aria-label="EFItrix home"><img src="/assets/efitrix-logo.png" alt="EFItrix" width="154" height="84" /><span className="brand-caption">TUNING & AIRFLOW RESEARCH</span></a>
        <button className="menu-button" type="button" aria-expanded={menuOpen} aria-controls="primary-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'}<span aria-hidden="true">{menuOpen ? '−' : '+'}</span></button>
        <nav id="primary-nav" aria-label="Main navigation" className={menuOpen ? 'nav open' : 'nav'}>
          <a href="/" onClick={closeMenu}>Home</a><a href="/services" onClick={closeMenu}>Services</a><a href="/new-products" onClick={closeMenu}>New Products</a><a href="/our-work" onClick={closeMenu}>Our Work</a><a href="/about" onClick={closeMenu}>About</a>
          <div className="tuning-dropdown" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFuelsOpen(false); }} onKeyDown={event => { if (event.key === 'Escape') { setFuelsOpen(false); event.currentTarget.querySelector('button').focus(); } }}><button className="tuning-toggle" type="button" aria-expanded={fuelsOpen} aria-controls="race-fuels-menu" onClick={() => { setFuelsOpen(!fuelsOpen); setTuningOpen(false); }}>RACE FUELS <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 4 4 4 4-4" /></svg></button>{fuelsOpen && <div className="tuning-menu" id="race-fuels-menu"><a href="/fuel-factory" onClick={closeMenu}>Fuel Factory</a><a href="/race-fuels/vp" onClick={closeMenu}>VP</a></div>}</div>
          <a href="/contact" onClick={closeMenu}>Contact</a>
          <div className="tuning-dropdown" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setTuningOpen(false); }} onKeyDown={event => { if (event.key === 'Escape') { setTuningOpen(false); event.currentTarget.querySelector('button').focus(); } }}>
            <button className="tuning-toggle" type="button" aria-expanded={tuningOpen} aria-controls="tuning-menu" onClick={() => setTuningOpen(!tuningOpen)}>Tuning <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 4 4 4 4-4" /></svg></button>
            {tuningOpen && <div className="tuning-menu" id="tuning-menu"><a href="/request-tune" onClick={closeMenu}>Request a Tune</a><a href="/tuning-prep" onClick={closeMenu}>Tuning Prep Checklist</a><a href="/dyno" onClick={closeMenu}>Dyno Waiver</a><a href="/emissions" onClick={closeMenu}>Emissions</a></div>}
          </div>
        </nav>
        <a className="header-cta" href="mailto:ryan@efitrix.com?subject=EFItrix%20Build%20Inquiry">Discuss your build <Arrow diagonal /></a>
      </div>
    </header>
    <main id="main">{productsOnly ? <ProductsSection standalone /> : vpOnly ? <VPPage /> : <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-image" role="img" aria-label="Recovered EFItrix Viper branding image" />
        <div className="hero-grid" aria-hidden="true" />
        <div className="shell hero-content">
          <p className="eyebrow"><span /> EFItrix / Germansville, Pennsylvania</p>
          <h1 id="hero-title">Precision tuning.<br /><em>Backed by<br className="desktop-break" /> real data.</em></h1>
          <p className="hero-description">Hub dyno tuning, remote calibration, and airflow development. A considered approach to power, drivability, and the complete engine combination.</p>
          <div className="hero-actions"><a className="button primary" href="mailto:ryan@efitrix.com?subject=EFItrix%20Build%20Inquiry">Let’s talk about your build <Arrow diagonal /></a><a className="text-link" href="#services">Explore our services <Arrow /></a></div>
          <p className="hero-location">IN THE SHOP & REMOTELY <span>•</span> STREET / TRACK / COMPETITION</p>
        </div>
        <div className="hero-foot shell"><span>PROFESSIONAL TUNING & AIRFLOW RESEARCH</span><a href="#services">Discover EFItrix <span aria-hidden="true">↓</span></a></div>
      </section>

      <section className="section services-section" id="services" aria-labelledby="services-title">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow">01 / What we do</p><h2 id="services-title">Built around<br />your combination.</h2></div><p className="section-intro">The right approach starts with how you use the vehicle—and what you want it to do better.</p></div>
          <div className="service-grid">{services.map(service => <article className="service-card" key={service.number}><div className="card-top"><span className="number">{service.number}</span><span className="service-mark" aria-hidden="true">{service.number === '01' ? '///' : service.number === '02' ? '↗' : '≋'}</span></div><h3>{service.title}</h3><p>{service.text}</p><div className="service-bottom"><span>{service.detail}</span><a href={service.href} aria-label={`Learn about ${service.title}`}><Arrow diagonal /></a></div></article>)}</div>
        </div>
      </section>

      <section className="section work-section" id="our-work" aria-labelledby="work-title">
        <div className="shell"><div className="section-heading"><div><p className="eyebrow">02 / The work behind the numbers</p><h2 id="work-title">Every build has a story.<br /><span className="muted">The details matter.</span></h2></div><p className="section-intro">The combination. The challenge. The changes. A closer look at the work will live here.</p></div>
          <div className="work-placeholder"><div className="project-frame" aria-hidden="true"><span className="frame-corner top-left" /><span className="frame-corner top-right" /><span className="frame-corner bottom-left" /><span className="frame-corner bottom-right" /><span className="crosshair">+</span><span>PROJECT PHOTOGRAPHY</span></div><div className="work-copy"><span className="pending-label">Preview / content to add</span><h3>Real vehicles.<br />Documented work.</h3><p>This space is reserved for EFItrix projects, original photographs, and results with the setup and testing context included.</p><div className="project-fields"><span>VEHICLE & SETUP</span><span>WORK PERFORMED</span><span>RESULTS & FINDINGS</span></div></div></div>
        </div>
      </section>

      <section className="section about-section" id="about" aria-labelledby="about-title"><div className="shell about-grid">
        <div className="portrait-placeholder"><div className="portrait-monogram" aria-hidden="true">RW<span>EFItrix</span></div><span className="pending-label">Ryan / shop portrait to add</span></div>
        <div className="about-copy"><p className="eyebrow">03 / The person behind the calibration</p><h2 id="about-title">Your build deserves<br />a conversation.</h2><p>EFItrix is led by Ryan Wilson, Owner / Lead Calibrator. The starting point is understanding your combination, how the vehicle is used, and what you want to improve.</p><p>From the calibration to the airflow behind it, the goal is to consider the engine as a complete system.</p><div className="signature"><span>Ryan Wilson</span><small>OWNER / LEAD CALIBRATOR</small></div><a className="text-link" href="/about">More about EFItrix <Arrow /></a></div>
      </div></section>

      <section className="section process-section" aria-labelledby="process-title"><div className="shell"><div className="section-heading"><div><p className="eyebrow">04 / Getting started</p><h2 id="process-title">A clear path forward.</h2></div><p className="section-intro">A conversation first. An approach that fits your vehicle. A shared understanding of the next step.</p></div><ol className="process-grid">{steps.map(([title, text], index) => <li key={title}><span className="process-number">0{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol></div></section>

      <ProductsSection />
      <RaceFuelsSection />

      <section className="contact-section" id="contact" aria-labelledby="contact-title"><div className="shell contact-grid"><div><p className="eyebrow">Let’s get into the details</p><h2 id="contact-title">What are<br />you building?</h2><p>Tell us about your vehicle and where you want to take it.</p></div><div className="contact-actions"><a className="button primary" href="mailto:ryan@efitrix.com?subject=EFItrix%20Build%20Inquiry">Start a conversation <Arrow diagonal /></a><a className="contact-email" href="mailto:ryan@efitrix.com">ryan@efitrix.com</a><a className="contact-phone" href="tel:+14846331483">484-633-1483</a><span>Germansville, Pennsylvania</span></div></div></section>
    </>}</main>
    <footer className="site-footer"><div className="shell footer-main"><a className="footer-brand" href="/" aria-label="EFItrix home"><img src="/assets/efitrix-logo.png" alt="EFItrix" width="178" height="86" /><small>PROFESSIONAL TUNING & AIRFLOW RESEARCH</small></a><div className="footer-links"><a href="/services">Services</a><a href="/new-products">New Products</a><a href="/equipment">Equipment</a><a href="/tuning-prep">Tuning Prep</a><a href="/contact">Contact</a><a href="https://www.instagram.com/efitrix_tuning" target="_blank" rel="noreferrer">Instagram <Arrow diagonal /></a></div></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} EFItrix. All rights reserved.</span><span>PRECISION / DATA / PERFORMANCE</span></div></footer>
  </>;
}
