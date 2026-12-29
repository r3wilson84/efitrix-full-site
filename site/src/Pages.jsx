import React, { useState } from 'react';
import { WorkGallery } from './ShopGallery.jsx';
import Photo from './Photo.jsx';
import { emailLink, inbox, requestLink } from './site.mjs';

function Action({ href, children, primary = false }) {
  return <a className={primary ? 'button primary' : 'text-link'} href={href}>
    {children} <span aria-hidden="true">{href.startsWith('mailto:') ? '↗' : '→'}</span>
  </a>;
}

function Intro({ label, title, children, banner }) {
  return <div className={'page-intro' + (banner ? ' page-banner' : '')}>
    {banner && <Photo src={'/images/banners/' + banner + '-banner.png'} className="page-art" />}
    <div className="shell">
      <p className="eyebrow">{label}</p>
      <h1>{title}</h1>
      {children && <div className="page-lede">{children}</div>}
    </div>
  </div>;
}

function Rows({ entries }) {
  return <div className="detail-list">{entries.map(([id, title, copy, label, href], i) =>
    <section className="detail-row" id={id} key={id}>
      <div><span className="process-number">0{i + 1}</span><h2>{title}</h2></div>
      <div><p>{copy}</p>{href && <Action href={href}>{label}</Action>}</div>
    </section>)}</div>;
}

function Next({ title = 'Ready to talk about your build?', children }) {
  return <div className="page-next"><h2>{title}</h2><div className="page-links">{children || <>
    <Action href="/request-tune" primary>Request a tune</Action><Action href="/contact">Contact us</Action>
  </>}</div></div>;
}

export function Services() {
  return <>
    <Intro label="EFItrix / Services" title="Tuning & development">
      Choose the type of testing that fits your vehicle, or tell us what needs attention and we’ll help you decide.
    </Intro>
    <div className="shell page-body">
      <div className="page-links"><Action href={requestLink(3)} primary>Help me choose</Action><Action href="/equipment">Equipment & facilities</Action><Action href="/tuning-prep">Tuning prep checklist</Action></div>
      <Rows entries={[
        ['hub', 'Hub dyno tuning', 'Direct hub coupling takes tire slip out of the measurement. We can hold a load point or run a sweep to work through fueling, timing and drivability on high-power or traction-limited builds.', 'Request hub dyno tuning', requestLink(0)],
        ['awd', 'AWD chassis dyno tuning', 'Our Mustang MD500 adds an in-shop option for all-wheel-drive vehicles. Share your model, drivetrain, tire setup and goals so we can confirm suitability and scheduling.', 'Request AWD chassis dyno tuning', requestLink(1)],
        ['remote', 'Remote tuning', 'We start by checking ECU and logging software compatibility. We review your current file, look at idle and cruise logs and agree on the next test before making a revision.', 'Request remote tuning', requestLink(2)],
        ['airflow', 'Airflow & cylinder heads', 'Compare intake and exhaust flow across valve lift on the SuperFlow SF-600. We use that data to guide port and chamber development, compare cylinder heads and evaluate changes to the induction system.', 'Discuss airflow testing', emailLink('Discuss airflow testing')],
        ['ecu', 'ECU strategy & diagnostics', 'Factory and standalone ECU work includes torque modeling, drivability, cylinder diagnostics, gear- or speed-based boost control, flex fuel, race fuel and engine protection strategies.', 'Discuss ECU support', emailLink('Discuss ECU support', 'tuning')],
        ['fuel', 'Injectors & fuel systems', 'Cleaning, flow matching and spray pattern checks help identify differences between injectors. We can also review fuel system compatibility when switching to ethanol or race fuel.', 'See injector equipment', '/equipment#injectors'],
        ['build', 'Engine & race car development', 'From planning an engine combination to assembling a race car, we support component inspection, ultrasonic and hot tank cleaning, rotating assembly balancing and calibration matched to the hardware.', 'Discuss a build', emailLink('Discuss a build')],
        ['track', 'Track & competition support', 'Bring the data and the driver’s notes. We review logs from each session, look at where the car behaves differently and plan the next calibration change.', 'Ask about track support', emailLink('Ask about track support')],
      ]} />
      <Next />
    </div>
  </>;
}

export function Equipment() {
  return <>
    <Intro label="Inside EFItrix / Germansville, PA" title="Equipment & facilities">
      From a single injector to a complete vehicle, here’s what we can test in the shop.
    </Intro>
    <div className="shell page-body">
      <Rows entries={[
        ['hub', 'High-capacity hub dyno', 'Our custom hub dyno is rated for 2,500 hp and 250 mph. Direct hub connections let us run steady-state and sweep tests without relying on tire grip. The load setup accounts for vehicle weight, tire size and wind resistance.', 'Request hub dyno tuning', requestLink(0)],
        ['awd', 'Mustang MD500 AWD chassis dyno', 'The MD500 gives us an all-wheel-drive chassis dyno option. Include your drivetrain and vehicle details with your request so we can check fitment before scheduling.', 'Request AWD chassis dyno tuning', requestLink(1)],
        ['airflow', 'SuperFlow SF-600 flow bench', 'Compare cylinder head intake and exhaust flow before and after port or chamber work. Test results help guide cylinder head development and camshaft selection.', 'Explore airflow services', '/services#airflow'],
        ['injectors', 'ASNU injector testing', 'We clean and test direct, port and side-feed injectors. The equipment supports 12–120 V injector drive, digital flow balance checks and spray pattern analysis.', 'Ask about injector testing', emailLink('Ask about injector testing')],
        ['ultrasonic', 'Ultrasonic cleaning', 'Ultrasonic cleaning helps remove carbon, oil residue and contamination from internal passages in injectors, housings and small engine components.'],
        ['hot-tank', 'Industrial hot tank', 'We degrease engine blocks, heads and large castings to remove oil, grease and gasket residue before inspection, machining or assembly.'],
        ['laser', '50 W fiber laser', 'We use the xTool fiber laser to mark timing references, part identification and shop or race car logos on steel and aluminum.'],
      ]} />
      <Next title="Planning a shop visit?"><Action primary href="/tuning-prep">Review the checklist</Action><Action href="/dyno">Dyno waiver</Action></Next>
    </div>
  </>;
}

export function Work() {
  return <>
    <WorkGallery />
    <div className="shell page-body">
      <h2 className="methods">How we compare results</h2>
      <Rows entries={[
        ['dyno-testing', 'Where did the runs split?', 'We line up the runs by engine speed and look for the first point where torque changes. Comparing boost, lambda, fuel pressure and timing at that point helps narrow down what to check next.', 'Compare dyno options', '/services'],
        ['head-testing', 'Did the port change help?', 'We compare the same port at the same valve lifts before and after a change. Looking across the lift range can reveal a loss lower in the curve even when peak airflow improves.', 'See the flow bench', '/equipment#airflow'],
        ['fuel-testing', 'Is one cylinder different?', 'A set of injectors can look fine at a glance. Comparing flow and spray patterns side by side can help identify a mismatch before changing the calibration.', 'See injector testing', '/equipment#injectors'],
      ]} />
      <Next title="More from the shop"><Action primary href="https://www.instagram.com/efitrix_tuning">Follow @efitrix_tuning</Action><Action href="/contact">Discuss your project</Action></Next>
    </div>
  </>;
}

export function Contact() {
  return <>
    <Intro label="EFItrix / Germansville, Pennsylvania" title="Contact EFItrix">
      Tell us about the vehicle, the work you have in mind and when you need it. We typically respond within 24 hours.
    </Intro>
    <div className="shell page-body">
      <div className="page-links"><Action primary href="tel:+14846331483">484-633-1483</Action><Action href={emailLink('General inquiry')}>{inbox.general}</Action><Action href="https://www.instagram.com/efitrix_tuning">@efitrix_tuning</Action></div>
      <Rows entries={[
        ['tuning', 'Tuning & dyno time', 'For hub dyno, Mustang MD500 AWD and remote tuning requests, send us your vehicle details through the form. Choose “Help me choose” if you’re unsure where to start.', 'Request a tune', '/request-tune'],
        ['fuels', 'Race fuels', <>Need a recommendation or a price? Start with <a className="inline-action" href="/fuel-factory#fuel-support">Fuel Factory</a> or <a className="inline-action" href="/race-fuels/vp#fuel-support">VP Racing Fuels</a>. Include your current blend, application and quantity.</>, 'Request a quote', '/?fuel=quote#race-fuels'],
        ['shop', 'Shop services & partnerships', 'For airflow work, injector service, build planning or a vendor inquiry, include your name, contact information and what you’d like to discuss.', 'Email EFItrix', emailLink('Email EFItrix')],
      ]} />
    </div>
  </>;
}

export function About() {
  return <>
    <Intro label="Germansville, Pennsylvania" title="About EFItrix" banner="about" />
    <div className="shell page-body story">
      <p className="eyebrow">Ryan Wilson / Owner & lead calibrator</p>
      <h2>Start with how the car is used.</h2>
      <p>At EFItrix, the first question is what you want the vehicle to do better. That might mean a cleaner idle with a different camshaft, a more predictable launch or a car that behaves consistently from one pass to the next.</p>
      <p>Ryan Wilson leads the calibration work. In the shop, we can check an injector, measure cylinder head airflow or test the entire combination under load. For remote tuning, we work through logs and calibration changes with you.</p>
      <p>We’ll explain what we’re measuring, what changed and which questions are still open. That’s how we approach both street and competition builds.</p>
      <Next title="Take a closer look"><Action primary href="/equipment">Explore the equipment</Action><Action href="/our-work">Our work</Action></Next>
    </div>
  </>;
}

export function Waiver() {
  return <>
    <Intro label="Before your appointment" title="Dyno waiver" banner="dyno-waiver" />
    <div className="shell page-body story">
      <h2>Hub dyno waiver</h2>
      <p>Review all three pages before your appointment. Bring the completed, signed waiver with you for hub dyno testing.</p>
      <div className="page-links">
        <a className="button primary" href="/shop/efitrix-dyno-waiver.pdf" download>Download waiver (PDF) <span aria-hidden="true">↓</span></a>
        <a className="text-link" href="/shop/efitrix-dyno-waiver.pdf" target="_blank" rel="noopener">View PDF in a new tab <span aria-hidden="true">↗</span></a>
      </div>
      <p>Scheduled for the Mustang MD500 AWD chassis dyno? <a className="inline-action" href={emailLink('AWD chassis dyno paperwork', 'tuning')}>Contact us for the right paperwork</a>.</p>
      <p><a className="inline-action" href="/tuning-prep">Review the tuning prep checklist</a> before you arrive.</p>
      <p>Need to arrange dyno time? <a className="inline-action" href="/request-tune">Start a tuning request</a>.</p>
    </div>
  </>;
}

export function Emissions() {
  return <>
    <Intro label="Vehicle use / Tuning" title="Emissions & compliance" banner="emissions" />
    <div className="shell page-body story">
      <h2>Discuss your application.</h2>
      <p>EFItrix is committed to responsible performance. Tuning options may vary based on local emissions regulations and intended vehicle use (street vs. off-road / competition only).</p>
      <p>Certain configurations may be designated for off-road or motorsport use only. Please contact us directly to discuss your goals and applicable regulations in your area.</p>
      <div className="page-links"><Action primary href={emailLink('Discuss emissions and vehicle use', 'tuning')}>Discuss emissions and vehicle use</Action><Action href="/contact">Contact us</Action></div>
    </div>
  </>;
}

export function NotFound() {
  return <>
    <Intro label="404 / EFItrix" title="Page not found">Check the address or use one of the links below.</Intro>
    <div className="shell page-body page-links"><Action primary href="/">Return home</Action><Action href="/services">Services</Action><Action href="/contact">Contact us</Action></div>
  </>;
}

const checklist = [
  ['Before the appointment', [
    'Fix any oil, coolant or fuel leaks before arrival.',
    'For a flex-fuel tune, arrive with five gallons of 93 octane in the tank so we can start on gasoline.',
    'Use fresh fuel for your setup. Ask about race fuel availability before your visit.',
    'Check battery health. A voltage drop can interrupt data logging or ECU programming.',
    'Discuss any active check engine lights or fault codes with us ahead of time.',
  ]],
  ['Vehicle details & hardware', [
    'Bring a list of modifications and part numbers where available.',
    'For boosted vehicles, check boost control, couplers, clamps and vacuum routing.',
    'Verify the spark plug heat range and gap.',
    'For flex fuel, verify the sensor wiring and ethanol content reading.',
    'Tell us about recent fuel system work so we can check pressure under load.',
  ]],
  ['Remote tuning & diagnostics', [
    'Have your current calibration file ready if available.',
    'Prepare recent idle and cruise logs. Wait for EFItrix approval before any wide-open-throttle testing.',
    'Note the fuel type, its age if the car has been sitting, ambient conditions and altitude.',
    'Describe when the issue occurs, including RPM, load, gear and coolant temperature.',
  ]],
];

export function Prep() {
  const [checked, setChecked] = useState(new Set());
  const total = checklist.reduce((count, [, items]) => count + items.length, 0);
  function toggle(item) {
    setChecked(current => {
      const next = new Set(current);
      if (next.has(item)) next.delete(item);
      else next.add(item);
      return next;
    });
  }
  return <>
    <Intro label="Tuning / Before you start" title="Tuning prep checklist">
      Review the items that apply to your setup. Check them off here or print a copy for the garage.
    </Intro>
    <div className="shell page-body">
      <div className="prep-tools">
        <span role="status">{checked.size} of {total} checked · This visit only</span>
        <button type="button" className="button primary" onClick={() => window.print()}>Print checklist</button>
      </div>
      {checklist.map(([title, items]) => <section className="detail-row prep-row" key={title}>
        <h2>{title}</h2>
        <div>{items.map(item => <label key={item}>
          <input type="checkbox" checked={checked.has(item)} onChange={() => toggle(item)} /><span>{item}</span>
        </label>)}</div>
      </section>)}
      <Next title="Before you visit"><Action href="/dyno" primary>Get the dyno waiver</Action><Action href="/request-tune">Request a tune</Action><Action href="/equipment">Shop equipment</Action></Next>
    </div>
  </>;
}
