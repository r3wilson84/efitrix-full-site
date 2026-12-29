import React from 'react';
import './fuel-support.css';

export function fuelEmail(subject, brand = 'Race fuels') {
  const body = `Fuel brand: ${brand}\n\nName:\nVehicle / engine:\nBoost or compression:\nCurrent fuel and fuel system:\nIntended use (street / track / competition):\nQuantity, if requesting a quote:\nPickup or delivery preference:\nQuestions / goals:\n`;
  return `mailto:fuel@efitrix.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function FuelSupport({ brand }) {
  const consultLabel = `Help me choose a ${brand} fuel`;
  const quoteLabel = `Request a ${brand} quote`;
  const benefits = [
    ['Fuel selection for your combination', 'Discuss boost, compression, intended use, and the fuel options that fit your engine.'],
    ['Compatibility, storage, and handling guidance', 'Consider the fuel system and how the fuel will be stored and used.'],
    ['Calibration considerations when changing fuels', 'Understand what a fuel change could mean for the calibration and testing approach.'],
    ['Pricing and order coordination', 'Confirm product availability, quantity, and pickup or delivery options before ordering.'],
  ];
  return <section id="fuel-support" className={`fuel-support ${brand === 'VP' ? 'fuel-support-vp' : ''}`} aria-labelledby="fuel-support-title"><div className="fuel-support-inner">
    <div className="fuel-support-heading"><p>EFItrix / {brand} support</p><h2 id="fuel-support-title">What you can expect</h2><span>Help choosing the fuel, understanding the setup, and planning the order.</span></div>
    <div className="fuel-support-grid"><ul className="fuel-benefits">{benefits.map(([title, description]) => <li key={title}><span aria-hidden="true">&#10003;</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ul>
      <aside className="fuel-consult-card"><h3>Not sure which fuel is best?</h3><p>Tell us about your build and goals. We can discuss suitable options before you request a quote.</p><a className="fuel-consult-button" href={fuelEmail(consultLabel, brand)}>{consultLabel}<span aria-hidden="true">&rarr;</span></a><a className="fuel-quote-button" href={fuelEmail(quoteLabel, brand)}>{quoteLabel}<span aria-hidden="true">&rarr;</span></a><small>Choose an option to open an email with the topic and helpful setup details already filled in.</small></aside>
    </div>
  </div></section>;
}
