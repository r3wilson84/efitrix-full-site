import React from 'react';
import { RaceFuelsSection } from './RaceFuels.jsx';

import { requestLink, quoteLink, emailLink, inbox } from './site.mjs';
import { FeaturedBuilds, ShopPhoto, ProductShowcase } from './ShopGallery.jsx';
import './home-refine.css';

const Arrow = ({ diagonal = false }) => <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d={diagonal ? 'M6 18 18 6M6 6h12v12' : 'M4 12h15m-6-6 6 6-6 6'} /></svg>;
const services = [
  ['Hub dyno tuning','Direct-to-hub testing for street cars and high-power builds.',requestLink(0)],
  ['AWD chassis dyno','Tune all four wheels on our Mustang MD500.',requestLink(1)],
  ['Remote tuning','Review logs and refine your tune with Ryan from your garage.', requestLink(2)],
  ['Porting & airflow','Cylinder heads, intake manifolds and SuperFlow SF-600 testing.', '/services#airflow'],
  ['Engine builds','Plan the rotating assembly, valvetrain and induction together.', '/services#build'],
  ['ECUs & race car wiring','Standalone ECU setup, wiring and diagnostics.', '/services#ecu'],
];
const shortcuts = [
  ['Services','#services','M4 18a8 8 0 1 1 16 0H4z M12 15l4-5 M6 11l2 1 M12 6v2 M18 11l-1 1'],
  ['Our work','#our-work','M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M16 8a1 1 0 1 0 0 .1'],
  ['Race fuels','#race-fuels','M3 21h12M5 21V4h8v17M5 10h8M13 13h2q2 0 2 2v2q0 3 2 3t2-3V9l-5-5M18 6v3l3 2'],
  ['Schedule a visit','/schedule','M4 5h16v16H4zM8 3v5m8-5v5M4 11h16M8 15h2m4 0h2m-8 3h2']
];
function QuickLinks(){
  return <nav className="hp-links" aria-label="Explore EFItrix"><div className="shell">
    {shortcuts.map(([label,url,path])=><a href={url} key={url}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" fill="none"><path d={path}/></svg>
      {label}<Arrow diagonal={url.startsWith('/')}/>
    </a>)}
  </div></nav>
}

export function ProductsSection({ standalone = true }) {
  const products = [
    ['EFItrix Track Package', 'Calibration, logging, and iteration support for track-focused builds.'],
    ['Fuel System Upgrades', 'Injectors, pumps, and supporting hardware for high-power setups.'],
    ['Electronics & Sensors', 'Widebands, pressure sensors, and monitoring solutions.'],
  ];
  const support = <>
    <div className="product-grid">{products.map(([title, description]) =>
      <article className="product-card" key={title}>
        <h3>{title}</h3><p>{description}</p>
        <a className="text-link" aria-label={`Ask about ${title}`} href={emailLink(title + ' inquiry')}>Ask about this option <Arrow diagonal /></a>
      </article>)}</div>
    <p className="products-status">Contact us to confirm fitment, pricing, and availability.</p>
  </>;
  if (standalone) return <ProductShowcase>{support}</ProductShowcase>;
  return <section id="new-products" className="hp-products" aria-labelledby="products-title">
    <div className="shell">
      <div className="hp-product-photo"><ShopPhoto id="itb-throttles"/></div>
      <div className="hp-product-copy">
        <p className="eyebrow">04 / In development</p>
        <h2 id="products-title">Gen 3 Viper parts</h2>
        <p>Follow our V10 projects from the first machined parts through testing.</p>
        <a href="/new-products#viper-itb">Individual throttle bodies <Arrow/></a>
        <a href="/new-products#viper-covers">Billet valve covers <Arrow/></a>
        <a href="/new-products#dry-sump">Dry sump oil systems <small>6-stage NA / 7-stage turbo</small><Arrow/></a>
      </div>
    </div>
  </section>;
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
          <p className="hero-description">Hub and AWD chassis dyno tuning, remote calibration and airflow development for street and competition cars.</p>
          <div className="hero-actions"><a className="button primary" href="/request-tune">Request a tune <Arrow diagonal /></a><a className="button hp-quote" href={quoteLink()}>Request a quote <Arrow diagonal /></a></div>
        </div>
      </section>
      <QuickLinks/>

      <section className="hp-services" id="services" aria-labelledby="services-title">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow">01 / What we do</p><h2 id="services-title">Tuning &amp; shop services</h2></div>
            <a className="text-link" href="/services">Compare all services <Arrow/></a></div>
          <div className="hp-service-grid">{services.map(([title, text, href],i)=>
            <a key={href} href={href}><span aria-hidden="true">0{i+1}</span><div><h3>{title}</h3><p>{text}</p></div><Arrow diagonal/></a>)}</div>
        </div>
      </section>

      <FeaturedBuilds />

      <section className="section about-section" id="about" aria-labelledby="about-title">
        <div className="shell about-grid">
          <figure className="shop-scene">
            <ShopPhoto id="camaro-ls3" />
            <figcaption>1968 Camaro · EFItrix LS3-based 416 CI street/race engine</figcaption>
          </figure>
          <div className="about-copy">
            <p className="eyebrow">03 / Behind the calibration</p>
            <h2 id="about-title">From the machine shop to the dyno</h2>
            <p>At 17, Ryan Wilson built a car with both a turbocharger and a supercharger. Finding someone to tune it proved harder than building it. That challenge led to a career in calibration, backed by 21 years of experience and a background in fluid dynamics and powersports machining.</p>
            <div className="signature"><span>Ryan Wilson</span><small>OWNER / LEAD CALIBRATOR</small></div>
            <a className="text-link" href="/about">Meet Ryan <Arrow /></a>
          </div>
        </div>
      </section>


      <ProductsSection standalone={false} />
      <RaceFuelsSection />

      <section className="contact-section" id="contact" aria-labelledby="contact-title">
        <div className="shell contact-grid">
          <div>
            <p className="eyebrow">Let’s get into the details</p>
            <h2 id="contact-title">What are<br />you building?</h2>
            <p>Request a tune, talk through a build or arrange a drop-off. Already booked? <a className="inline-action" href="/customer-portal">Open your portal</a> or <a className="inline-action" href="/tuning-prep">check your prep list</a>.</p>
          </div>
          <div className="contact-actions">
            <a className="button primary" href="/request-tune">Request a tune <Arrow diagonal /></a>
            <a className="button schedule-link" href="/schedule">Schedule an appointment <Arrow diagonal /></a>
            <a className="text-link hp-contact-quote" href={quoteLink()}>Request a quote <Arrow diagonal/></a>
            <a className="contact-email" href={emailLink("EFItrix build inquiry")}>{inbox.general}</a>
            <a className="contact-phone" href="tel:+14846331483">484-633-1483</a>
            <span>Germansville, Pennsylvania</span>
          </div>
        </div>
      </section>


  </>;
}
