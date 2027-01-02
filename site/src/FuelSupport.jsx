import React from 'react';
import './fuel-support.css';
import { fuelEmail } from './site.mjs';

export default function FuelSupport({ brand }) {
  return <section className="shell rf-columns rf-support" id="fuel-support" aria-labelledby="fuel-support-title">
    <div>
      <p className="work-label">EFItrix / Fuel selection</p>
      <h2 id="fuel-support-title">What you can expect</h2>
      <p>Tell us about your engine, compression, boost and where you race. If you’re switching brands, send the part number from your current pail or drum.</p>
      <p>We’ll look at your injectors, pumps and tune with you, flag any changes the new blend may need and talk through storage and handling.</p>
      <a className="rf-link" href={fuelEmail('Help me choose a ' + brand + ' fuel', brand)}>Get a fuel recommendation ↗</a>
    </div>
    <aside id="pricing">
      <p className="work-label">Pricing &amp; pickup</p>
      <h3>When do you need it?</h3>
      <p>{brand === 'VP' ? 'We keep limited quantities of C85 and Nitro 50-50. Plan on about a week for other VP fuels.' : 'We keep most Fuel Factory blends on hand. Ask us about any blend in the catalog, including those not listed here.'}</p>
      <p>Send the fuel, container size, quantity and date you need it. We’ll confirm stock, pricing and pickup or delivery options before you order.</p>
      <a className="rf-btn" href={fuelEmail('Request a ' + brand + ' quote', brand)}>Request a {brand} quote <span aria-hidden="true">↗</span></a>
    </aside>
  </section>;
}
