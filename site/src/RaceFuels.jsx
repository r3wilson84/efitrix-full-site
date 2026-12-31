import React, { useEffect, useState } from 'react';
import FuelAvailability from './FuelAvailability.jsx';
import FuelSupport from './FuelSupport.jsx';

import Photo from './Photo.jsx';
import { fuelEmail, fuelIndex, fuelTabs } from './site.mjs';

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

const factoryPDF = file => 'https://fuelfactoryusa.com/wp-content/uploads/2025/06/' + file + '.pdf';
const factoryFuels = [
  { name: 'F E1', type: 'Race E85', url: sources.fe1,
    description: 'Fuel Factory blends 85% ethanol with 15% ultra-pure hydrocarbons. If you’re moving over from pump E85, tell us what ethanol content you tuned on and what injectors and pumps you run.',
    specs: { MON: 91, RON: 108, 'Specific gravity': '0.775' } },
  { name: 'F 100', type: 'Unleaded', url: factoryPDF('F-100'),
    description: 'An oxygenated, unleaded gasoline rated at 100 octane (R+M)/2. Tell us your compression ratio, current fuel and how often the car sees track time.',
    specs: { MON: 95, RON: 105, 'Specific gravity': '0.748' } },
  { name: 'F 110', type: 'Leaded', url: factoryPDF('F-110'),
    description: 'A leaded race gasoline rated at 110 octane (R+M)/2. Send your class fuel rules and engine combination so we can check the fit before you order.',
    specs: { MON: 105, RON: 115, 'Specific gravity': '0.735' } },
  { name: 'F 1', type: 'Methanol', url: factoryPDF('F-1'),
    description: 'Fuel Factory’s race methanol. Let us know which fuel you run now, what your class allows and how much you need for the next event.',
    specs: { Purity: '99.9%', 'Specific gravity': '0.795' } },
];
const vpFuels = [
  { name: 'C85', type: 'Race ethanol', url: 'https://vpracingfuels.com/products/c85', stocked: true,
    description: 'A fixed-specification, unleaded ethanol fuel. VP calls for MTBE-compatible injectors. Send your injector part number and current blend so we can review the change with you.',
    specs: { MON: '86.5', RON: 106, 'Specific gravity': '0.7940' } },
  { name: 'Nitro 50-50', type: 'Nitro / methanol', stocked: true,
    url: 'https://vpracingfuels.com/products/nitro-50-50-methanol-nitromethane-racing-fuel',
    description: 'VP’s equal blend of nitromethane and methanol for competition. Include your class requirements and event date when checking availability.',
    specs: { Nitromethane: '50%', Methanol: '50%', 'Specific gravity': '0.9750' } },
  { name: 'X85', type: 'Race E85', url: sources.vp,
    description: 'VP specifies 85% ethanol and 15% premium hydrocarbons. X85 and C85 have different formulations. Tell us which one your tune was developed on.',
    specs: { MON: '95.2', RON: 108, 'Specific gravity': '0.7800' } },
  { name: 'MS 109', type: 'Unleaded', url: 'https://vpracingfuels.com/products/vp-ms-109',
    description: 'An oxygenated, unleaded gasoline. The 109 in its name is the research octane number. VP lists the average of research and motor octane at 104.',
    specs: { MON: 99, RON: 109, 'Specific gravity': '0.7250' } },
  { name: 'C16', type: 'Leaded', url: 'https://vpracingfuels.com/products/c16-fuel',
    description: 'A leaded race gasoline for competition builds. Tell us about your boost or nitrous setup and any fuel restrictions in your class.',
    specs: { MON: 116, RON: '>120', 'Specific gravity': '0.7350' } },
  { name: 'M1', type: 'Methanol', url: 'https://vpracingfuels.com/collections/best-sellers/products/m1-fuel-methanol-race-fuel',
    description: 'VP’s race methanol with a published minimum purity of 99.95%. Include your class, container quantity and race date when requesting a quote.',
    specs: { 'Min. purity': '99.95%', 'Specific gravity': '0.7950' } },
];

function BlendGuide({ brand, fuels, vp, checkStock }) {
  const [fuel, select] = useState(fuels[0]);
  return <section className="shell rf-guide" id="data" aria-labelledby="rf-guide-heading">
    <div className="rf-heading">
      <div><p className="work-label">Featured fuels / {brand}</p><h2 id="rf-guide-heading">Choose a blend</h2></div>
      <p>Pick a fuel to see its specs and request pricing. {!vp && <a href="https://fuelfactoryusa.com/our-fuels/" {...external}>Full catalog ↗</a>}</p>
    </div>
    <div className="rf-options" role="group" aria-label="Featured blends">
      {fuels.map(item => <button type="button" key={item.name} aria-pressed={fuel === item} aria-controls="rf-info" onClick={() => select(item)}>
        <strong>{item.name}</strong><span>{item.type}</span>
      </button>)}
    </div>
    <div className="rf-panel" id="rf-info">
      <div aria-live="polite" aria-atomic="true">
        <div className="rf-name"><h3>{brand} {fuel.name}</h3>
          <span>{vp ? (fuel.stocked ? 'Usually on hand' : 'Special order · About 1 week') : 'Confirm availability'}</span>
        </div>
        <p>{fuel.description}</p>
        <dl>{Object.entries(fuel.specs).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <div className="rf-request">
        <button type="button" className="rf-btn" onClick={() => checkStock(fuel.name)} aria-haspopup="dialog">Check availability <span aria-hidden="true">→</span></button>
        <a className="rf-link" href={fuelEmail('Request a ' + brand + ' ' + fuel.name + ' quote', brand)}>Get pricing for {fuel.name} <span aria-hidden="true">↗</span></a>
        <a className="rf-link" href={fuel.url} {...external}>{fuel.name} {vp ? 'manufacturer specs' : 'data sheet (PDF)'} ↗</a>
        <small>Pricing requests open in your email app.</small>
      </div>
    </div>
    <p className="rf-footnote">MON = motor octane number. RON = research octane number. Values shown are from {brand}.</p>
  </section>;
}

function EthanolGuide({ vp }) {
  const name = vp ? 'VP X85' : 'Fuel Factory F E1';
  return <section className="rf-compare" id="e85" aria-labelledby="rf-comparison">
    <div className="shell rf-columns">
      <div>
        <p className="work-label">From the dyno to the track</p>
        <h2 id="rf-comparison">Race E85 <em>vs.</em> pump E85</h2>
        <p>What was in the tank when we tuned the car? That’s the first question we ask when a customer switches fuels. Pump E85 varies by season and region. A race blend with a fixed formula gives us a repeatable starting point.</p>
        <details><summary>Why does the other 15% matter?</summary>
          <p>An ethanol sensor tells you the ethanol content. It can’t tell you the octane rating. The other ingredients influence knock resistance and how readily the fuel vaporizes. Even with the same ethanol reading, it’s worth reviewing your calibration before changing blends.</p>
        </details>
      </div>
      <div className="rf-chart">
        <div><strong>51–83%</strong><span>Pump E85<br />Ethanol content</span></div>
        <div className="rf-bar rf-range" aria-hidden="true" />
        <div><strong>85%</strong><span>{name}<br />Ethanol content</span></div>
        <div className="rf-bar" aria-hidden="true" />
        <p>{vp ? 'X85 uses 15% premium hydrocarbons. C85 has a separate formulation.' : 'The remaining 15% of F E1 is ultra-pure hydrocarbons.'}</p>
        <div className="rf-sources"><a href={sources.doe} {...external}>DOE pump specs ↗</a><a href={vp ? sources.vp : sources.fe1} {...external}>{name} specs ↗</a></div>
      </div>
    </div>
  </section>;
}

export function FuelInquiry({ brand, initial = '', close }) {
  return <div className={brand === 'VP' ? 'rf-page rf-vp' : 'rf-page'}>
    <FuelAvailability brand={brand} fuels={brand === 'VP' ? vpFuels : factoryFuels} initial={initial} close={close} />
  </div>;
}

function FuelPage({ vp = false }) {
  const brand = vp ? 'VP' : 'Fuel Factory';
  const fuels = vp ? vpFuels : factoryFuels;
  const [selection, checkStock] = useState(null);
  return <div className={'rf-page' + (vp ? ' rf-vp' : '')}>
    <section className="rf-hero">
      <Photo className="rf-photo" src={vp ? '/images/vp-drums.jpg' : '/images/fuelpouring.png'} sizes="(max-width: 740px) 100vw, 62vw" />
      <div className="shell">
        <p className="work-label">{vp ? 'EFItrix / Race fuel guide' : 'EFItrix / Authorized distributor'}</p>
        <h1>{vp ? 'VP Racing' : 'Fuel Factory'}<br /><em>{vp ? 'Fuels' : 'Race Fuels'}</em></h1>
        <p className="rf-lede">{vp ? <>We usually have <b>C85</b> and <b>Nitro 50-50</b> on hand in limited quantities. Allow about <b>one week</b> for other VP fuels by special order.</> : <>We stock <b>most Fuel Factory blends</b> in Germansville, PA. Let us know what you run and how much you need so we can confirm your pickup.</>}</p>
        <div className="rf-actions">
          <button type="button" className="rf-btn" onClick={() => checkStock('')} aria-haspopup="dialog">Check availability <span aria-hidden="true">→</span></button>
          <a className="rf-link" href="#data">Explore blends ↓</a>
          <a className="rf-link" href="#pricing">Request a quote →</a>
        </div>
      </div>
    </section>
    <nav className="rf-nav" aria-label="Race fuel guide"><div className="shell">
      <a href="#data">Blends &amp; specs</a><a href="#e85">Race vs. pump E85</a><a href="#fuel-support">Fuel selection</a>
      <a href={vp ? '/fuel-factory' : '/race-fuels/vp'}>{vp ? 'Fuel Factory' : 'VP Racing Fuels'} →</a>
    </div></nav>
    <BlendGuide brand={brand} vp={vp} fuels={fuels} checkStock={checkStock} />
    {selection !== null && <FuelInquiry brand={brand} initial={selection} close={() => checkStock(null)} />}
    <EthanolGuide vp={vp} />
    <FuelSupport brand={brand} />
  </div>;
}

export function VPPage() { return <FuelPage vp />; }
export function FuelFactoryPage() { return <FuelPage />; }
