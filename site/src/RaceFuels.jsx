import React, { useEffect, useState } from 'react';
import FuelSupport, { fuelEmail } from './FuelSupport.jsx';

import Photo from './Photo.jsx';
import { fuelIndex, fuelTabs } from './site.mjs';

const external = { target: '_blank', rel: 'noreferrer' };
const sources = {
  doe: 'https://afdc.energy.gov/fuels/ethanol-e85-specs',
  fe1: 'https://fuelfactoryusa.com/wp-content/uploads/2025/06/F-E1.pdf',
  vp: 'https://vpracingfuels.com/products/x85-fuel',
};
const tabs = ['Overview', 'Request a quote', 'Race E85 vs Pump', 'Data Sheets'];

export function EthanolComparison() {
  return <div className="ethanol-comparison">
    <h3>Same E85 label. Different fuel specifications.</h3>
    <p>For a performance build, the formulation matters as much as the name on the pump.</p>
    <div className="ethanol-grid"><div><span className="ethanol-label">Pump E85 / flex fuel</span><strong>51–83%<small>ethanol by volume</small></strong><p>Seasonal and regional blending helps flex-fuel vehicles start and operate in changing weather. The ethanol percentage can change between fills.</p></div><div><span className="ethanol-label">F E1 / VP X85</span><strong>85%<small>specified ethanol content</small></strong><p>Fuel Factory specifies 15% ultra-pure hydrocarbons for F E1. VP specifies 15% premium hydrocarbons for X85.</p></div></div>
    <details className="fuel-explainer"><summary>Why the other 15% matters</summary><div><p>The remaining blend components help determine the finished fuel’s knock resistance, volatility, and calibration requirements. Two fuels with similar ethanol content can still have different specifications.</p><p>An ethanol-content reading does not identify the complete formulation or measure octane. Check the product data sheet and confirm your fuel system and calibration suit the blend.</p><p>Pump E85 can be used in performance applications with suitable hardware and calibration. A defined race blend helps keep the fuel consistent between dyno sessions and track days.</p></div></details>
    <p className="fuel-sources">Fuel specifications from  <a href={sources.doe} {...external}>DOE pump E85 guidance</a><a href={sources.fe1} {...external}>Fuel Factory F E1</a><a href={sources.vp} {...external}>VP X85</a></p>
  </div>;
}

export function RaceFuelsSection() {
  const [active, setActive] = useState(() => fuelIndex(location.search));
  useEffect(() => {
    const sync = () => setActive(fuelIndex(location.search));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const switchTab = index => {
    setActive(index);
    const url = new URL(location.href);
    if (index) url.searchParams.set('fuel', fuelTabs[index]);
    else url.searchParams.delete('fuel');
    url.hash = 'race-fuels';
    history.replaceState(history.state, '', url);
  };
  const showComparison = () => {
    switchTab(2);
    window.requestAnimationFrame(() => {
      document.getElementById('fuel-tab-2')?.focus({ preventScroll: true });
      document.getElementById('fuel-tabs')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };
  return <section className="race-section" id="race-fuels" aria-labelledby="race-fuels-title"><Photo className="fuel-photo" src="/images/fuelpouring.png" lazy /><div className="shell race-shell">
    <div className="race-heading"><div><p className="race-kicker">Authorized Fuel Factory distributor / EFItrix</p><h2 id="race-fuels-title">Fuel Factory<br /><span>Race Fuels</span></h2></div><p>Get help choosing a blend, checking fuel system compatibility and arranging pickup or delivery.</p></div>
    <div className="race-body"><div className="race-main"><div id="fuel-tabs" className="race-tabs" role="tablist" aria-label="Fuel Factory information">{tabs.map((tab, index) => <button type="button" role="tab" id={`fuel-tab-${index}`} aria-controls="fuel-information" aria-selected={active === index} tabIndex={active === index ? 0 : -1} key={tab} onClick={() => switchTab(index)} onKeyDown={event => { let next = index; if (event.key === 'ArrowRight') next = (index + 1) % tabs.length; else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length; else if (event.key === 'Home') next = 0; else if (event.key === 'End') next = tabs.length - 1; else return; event.preventDefault(); switchTab(next); document.getElementById(`fuel-tab-${next}`).focus(); }}>{tab}</button>)}</div>
      <div className="race-panel" id="fuel-information" role="tabpanel" aria-labelledby={`fuel-tab-${active}`} tabIndex="0">
        {active === 0 && <><h3>A blend for the way you build.</h3><p>EFItrix helps Fuel Factory customers consider compression, boost, intended use, and fuel-system compatibility before choosing a blend.</p><div className="fuel-categories"><span>Unleaded</span><span>Leaded</span><span>Ethanol / Methanol</span></div><p className="home-fuel-support-note"><a href="/fuel-factory#fuel-support">See what you can expect from EFItrix &rarr;</a></p><a className="race-link" href="/fuel-factory">Fuel Factory information & ordering <span aria-hidden="true">→</span></a></>}
        {active === 1 && <><h3>Get pricing for your blend.</h3><p>Ask for current pricing by blend and quantity. Include your vehicle, engine combination, intended use, and whether you need a pail or drum.</p><div className="race-panel-actions"><a className="race-button" href={fuelEmail("Request a quote", "Fuel Factory")}>Request a quote</a><a className="race-link" href="/fuel-factory#pricing">Ordering details →</a></div></>}
        {active === 2 && <EthanolComparison />}
        {active === 3 && <><h3>Compare fuel specifications.</h3><p>Check ethanol content, octane rating method, fuel-system compatibility, and handling requirements for the specific product.</p><div className="fuel-document-links"><a href={sources.fe1} {...external}>Fuel Factory F E1 specification <span>PDF ↗</span></a><a href="https://fuelfactoryusa.com/our-fuels/" {...external}>Fuel Factory fuel range & specifications <span>↗</span></a><a href={sources.vp} {...external}>VP X85 product specification <span>↗</span></a><a href="/fuel-factory#data">More Fuel Factory information <span>→</span></a></div></>}
      </div>
    </div><aside className="race-sidebar"><span className="race-kicker">Get the right blend faster</span><h3>Start with <br />your setup.</h3><p>Tell us the compression, boost, fuel system, and intended use. We’ll discuss the options and confirm availability.</p><a className="race-button" href={fuelEmail("Get a fuel recommendation", "Fuel Factory")}>Get a fuel recommendation <span aria-hidden="true">↗</span></a><button className="fuel-education-link" type="button" aria-label="Why race E85 differs from pump E85" onClick={showComparison}><span><strong>Race E85 vs. pump E85</strong><small>See what changes and why it matters</small></span><span className="education-arrow" aria-hidden="true">&rarr;</span></button><a className="race-link" href="/race-fuels/vp">Explore VP Racing Fuels <span aria-hidden="true">→</span></a></aside></div>
    <p className="race-brand-note">FUEL FACTORY / Distributed by EFItrix <span>Race fuel guidance, specifications & ordering</span></p>
  </div></section>;
}

export function VPPage() {
  return <><section className="section vp-section"><div className="shell"><p className="eyebrow">Race Fuels / VP</p><h1>VP Racing Fuels</h1><p className="vp-intro">Compare the fuel specification with the needs of your engine combination. Contact EFItrix to discuss the blend, quantity, and availability.</p><div className="vp-product"><div><span className="pending-label">Product spotlight / manufacturer specification</span><h2>VP X85</h2><p>VP specifies X85 as an unleaded blend of 85% ethanol and 15% premium hydrocarbons. It is intended for compatible fuel systems and a calibration suited to that fuel.</p><a className="text-link" href={sources.vp} {...external}>View VP’s X85 specification ↗</a></div><div className="vp-fact"><strong>85 / 15</strong><span>ETHANOL / PREMIUM HYDROCARBONS</span><a className="button primary" href={fuelEmail("Ask about VP fuel", "VP")}>Ask about VP fuel →</a></div></div><FuelSupport brand="VP" /><EthanolComparison /></div></section></>;
}

export function FuelFactoryPage() {
  return <>
    <section className="race-section factory-page">
      <Photo className="fuel-photo" src="/images/fuelpouring.png" />
      <div className="shell">
        <p className="race-kicker">Authorized distributor / EFItrix</p>
        <h1>Fuel Factory <span>Race Fuels</span></h1>
        <p className="factory-lede">Choosing a fuel for the first time or switching from another brand? Send us your setup or the part number you use now. We’ll help narrow down the blend and confirm availability.</p>
        <div className="race-panel-actions">
          <a className="race-button" href={fuelEmail('Request a quote', 'Fuel Factory')}>Request a quote <span aria-hidden="true">↗</span></a>
          <a className="race-link" href="#fuel-support">Help choosing a fuel ↓</a>
          <a className="race-link" href="#data">Data sheets ↓</a>
        </div>
      </div>
    </section>
    <div className="shell factory-info">
      <div>
        <section id="pricing">
          <p className="race-kicker">Pricing & ordering</p>
          <h2>Which blend and how much?</h2>
          <p>Ask for current pricing by blend and quantity. Include the container size you need, where you’re located and when you need the fuel. We’ll confirm pickup or delivery options before you order.</p>
          <a className="race-link" href={fuelEmail('Request a quote', 'Fuel Factory')}>Request a quote <span aria-hidden="true">↗</span></a>
        </section>
        <section id="data">
          <p className="race-kicker">Manufacturer data sheets</p>
          <h2>Check the fuel specs.</h2>
          <div className="fuel-document-links">
            <a href={sources.fe1} {...external}>Fuel Factory F E1 specification <span>PDF ↗</span></a>
            <a href="https://fuelfactoryusa.com/our-fuels/" {...external}>Fuel Factory product catalog and data sheets <span>↗</span></a>
            <a href="/?fuel=e85#race-fuels">Race E85 vs. pump E85 <span>→</span></a>
          </div>
        </section>
      </div>
      <aside className="race-sidebar">
        <span className="race-kicker">Fuel categories</span>
        <h2>Tell us what you run.</h2>
        {[
          ['Unleaded', 'Include your engine, compression ratio, power adder and intended use.'],
          ['Leaded', 'Tell us the competition class, applicable fuel rules and the blend you currently use.'],
          ['Ethanol / methanol', 'Include your fuel system, current blend and storage plans. Let us know if you’re changing fuels.'],
        ].map(([label, copy]) => <div className="fuel-category" key={label}><h3>{label}</h3><p>{copy}</p></div>)}
        <a className="race-button" href={fuelEmail('Get a fuel recommendation', 'Fuel Factory')}>Get a fuel recommendation <span aria-hidden="true">↗</span></a>
      </aside>
    </div>
    <FuelSupport brand="Fuel Factory" />
  </>;
}
