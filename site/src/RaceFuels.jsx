import React, { useState } from 'react';

const external = { target: '_blank', rel: 'noreferrer' };
const sources = {
  doe: 'https://afdc.energy.gov/fuels/ethanol-e85-specs',
  fe1: 'https://fuelfactoryusa.com/wp-content/uploads/2025/06/F-E1.pdf',
  vp: 'https://vpracingfuels.com/products/x85-fuel',
};
const tabs = ['Overview', 'Price List', 'Race E85 vs Pump', 'Data Sheets'];

export function EthanolComparison() {
  return <div className="ethanol-comparison">
    <h3>Same E85 label. Different fuel specifications.</h3>
    <p>For a performance build, the formulation matters as much as the name on the pump.</p>
    <div className="ethanol-grid"><div><span className="ethanol-label">Pump E85 / flex fuel</span><strong>51–83%<small>ethanol by volume</small></strong><p>Seasonal and regional blending helps flex-fuel vehicles start and operate in changing weather. The ethanol percentage can change between fills.</p></div><div><span className="ethanol-label">F E1 / VP X85</span><strong>85%<small>specified ethanol content</small></strong><p>F E1 uses 15% controlled hydrocarbon components; VP X85 uses 15% premium hydrocarbons. Each product has its own published finished-fuel specification.</p></div></div>
    <details className="fuel-explainer"><summary>Why the other 15% matters</summary><div><p>The remaining blend components help determine the finished fuel’s knock resistance, volatility, and calibration requirements. Two fuels with similar ethanol content can still have different specifications.</p><p>An ethanol-content reading does not identify the complete formulation or measure octane. Compare the actual fuel data sheet—not just the E-number—and check that the calibration and fuel system suit the fuel you select.</p><p>Pump E85 can be used in performance applications with suitable hardware and calibration. Race fuel offers a defined product specification to build the tuning approach around; it is not a universal horsepower guarantee.</p></div></details>
    <p className="fuel-sources">Specification references: <a href={sources.doe} {...external}>DOE pump E85 guidance</a><a href={sources.fe1} {...external}>Fuel Factory F E1</a><a href={sources.vp} {...external}>VP X85</a></p>
  </div>;
}

export function RaceFuelsSection() {
  const [active, setActive] = useState(0);
  const switchTab = index => { setActive(index); };
  const showComparison = () => {
    setActive(2);
    window.requestAnimationFrame(() => {
      document.getElementById('fuel-tab-2')?.focus({ preventScroll: true });
      document.getElementById('fuel-information')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };
  return <section className="race-section" id="race-fuels" aria-labelledby="race-fuels-title"><div className="shell race-shell">
    <div className="race-heading"><div><p className="race-kicker">Authorized Fuel Factory distributor / EFItrix</p><h2 id="race-fuels-title">Fuel Factory<br /><span>Race Fuels</span></h2></div><p>Fuel selection is part of the combination. Explore the blends, compare the specifications, and talk with EFItrix about the right starting point for your application.</p></div>
    <div className="race-body"><div className="race-main"><div className="race-tabs" role="tablist" aria-label="Fuel Factory information">{tabs.map((tab, index) => <button type="button" role="tab" id={`fuel-tab-${index}`} aria-controls="fuel-information" aria-selected={active === index} tabIndex={active === index ? 0 : -1} key={tab} onClick={() => switchTab(index)} onKeyDown={event => { let next = index; if (event.key === 'ArrowRight') next = (index + 1) % tabs.length; else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length; else if (event.key === 'Home') next = 0; else if (event.key === 'End') next = tabs.length - 1; else return; event.preventDefault(); switchTab(next); document.getElementById(`fuel-tab-${next}`).focus(); }}>{tab}</button>)}</div>
      <div className="race-panel" id="fuel-information" role="tabpanel" aria-labelledby={`fuel-tab-${active}`} tabIndex="0">
        {active === 0 && <><h3>A blend for the way you build.</h3><p>EFItrix helps Fuel Factory customers consider compression, boost, intended use, and fuel-system compatibility before choosing a blend.</p><div className="fuel-categories"><span>Unleaded</span><span>Leaded</span><span>Ethanol / Methanol</span></div><ul><li>Selection guidance for boosted and high-compression combinations</li><li>Storage, handling, and repeatable tuning considerations</li><li>Pricing and pickup or delivery coordination by inquiry</li></ul><a className="race-link" href="/fuel-factory">Fuel Factory information & ordering <span aria-hidden="true">→</span></a></>}
        {active === 1 && <><h3>Plan the fuel with the build.</h3><p>Ask for current pricing by blend and quantity. Include your vehicle, engine combination, intended use, and whether you need a pail or drum.</p><div className="race-panel-actions"><a className="race-button" href="mailto:fuel@efitrix.com?subject=Race%20Fuel%20Pricing%20Inquiry">Request current pricing</a><a className="race-link" href="/fuel-factory#pricing">Fuel Factory price list →</a></div></>}
        {active === 2 && <EthanolComparison />}
        {active === 3 && <><h3>Read the specification. Choose with context.</h3><p>Check ethanol content, octane rating method, fuel-system compatibility, and handling requirements for the specific product.</p><div className="fuel-document-links"><a href={sources.fe1} {...external}>Fuel Factory F E1 specification <span>PDF ↗</span></a><a href="https://fuelfactoryusa.com/our-fuels/" {...external}>Fuel Factory fuel range & specifications <span>↗</span></a><a href={sources.vp} {...external}>VP X85 product specification <span>↗</span></a><a href="/fuel-factory#data">More Fuel Factory information <span>→</span></a></div></>}
      </div>
    </div><aside className="race-sidebar"><span className="race-kicker">Get the right blend faster</span><h3>Start with<br />your setup.</h3><p>Tell us the compression, boost, fuel system, and intended use. We’ll discuss the options and confirm availability.</p><a className="race-button" href="mailto:fuel@efitrix.com?subject=Race%20Fuel%20Recommendation">Get a fuel recommendation <span aria-hidden="true">↗</span></a><button className="fuel-education-link" type="button" aria-label="Why race E85 differs from pump E85" onClick={showComparison}><span><strong>Race E85 vs. pump E85</strong><small>See what changes and why it matters</small></span><span className="education-arrow" aria-hidden="true">&rarr;</span></button><a className="race-link" href="/race-fuels/vp">Explore VP Racing Fuels <span aria-hidden="true">→</span></a></aside></div>
    <p className="race-brand-note">FUEL FACTORY / Distributed by EFItrix <span>Race fuel guidance, specifications & ordering</span></p>
  </div></section>;
}

export function VPPage() {
  return <><section className="section vp-section"><div className="shell"><p className="eyebrow">Race Fuels / VP</p><h1>VP Racing Fuels</h1><p className="vp-intro">Compare the fuel specification with the needs of your engine combination. Contact EFItrix to discuss the blend, quantity, and availability.</p><div className="vp-product"><div><span className="pending-label">Product spotlight / manufacturer specification</span><h2>VP X85</h2><p>VP specifies X85 as an unleaded blend of 85% ethanol and 15% premium hydrocarbons. It is intended for compatible fuel systems and a calibration suited to that fuel.</p><a className="text-link" href={sources.vp} {...external}>View VP’s X85 specification ↗</a></div><div className="vp-fact"><strong>85 / 15</strong><span>ETHANOL / PREMIUM HYDROCARBONS</span><a className="button primary" href="mailto:fuel@efitrix.com?subject=VP%20Race%20Fuel%20Inquiry">Ask about VP fuel →</a></div></div><EthanolComparison /><p className="vp-stock-note">Contact us for current product availability, pricing, and pickup or delivery options.</p></div></section></>;
}
