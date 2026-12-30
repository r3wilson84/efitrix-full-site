import React, { useState } from 'react';
import { ShopPhoto, WorkGallery } from './ShopGallery.jsx';
import Photo from './Photo.jsx';
import { emailLink, fuelEmail, inbox, requestLink, platforms, quoteLink } from './site.mjs';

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

const tuningServices = [
  ['hub', 'Hub dyno tuning', '4–5 hours', 'High-power builds', 'We connect directly to the driven hubs so tire slip won’t skew a pull. That gives us a repeatable way to refine fueling and ignition under load.', 'Request hub tuning'],
  ['awd', 'AWD chassis dyno', '4–5 hours', 'All-wheel drive', 'On our Mustang MD500, both axles turn rollers with the wheels installed. Send your drivetrain and tire sizes so we can confirm fitment.', 'Request AWD tuning'],
  ['remote', 'Remote tuning', '90 minutes', 'At your location', 'We check ECU and software compatibility, walk you through data logging and review revisions with you. Tell us when the issue shows up so we can find it in the log.', 'Request remote tuning'],
];

function TuningIcon({ kind }) {
  return <svg viewBox="0 0 64 48" height="48" width="64" fill="none" strokeWidth="2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'hub' ? <>
      <path d="M18 41H7V9h11m17 0h12l10 9v13L47 41H35M7 15h6M7 21h5M7 27h5M7 33h6M51 17v16"/>
      <circle cx="26" cy="25" r="19" fill="#191c1f"/><circle cx="26" cy="25" r="13" stroke="var(--orange)"/>
      <circle cx="26" cy="25" r="5"/>{[0,72,144,216,288].map(angle=><circle key={angle} cx="26" cy="16" r="1" stroke="var(--orange)" transform={'rotate('+angle+' 26 25)'}/>)}
    </> : kind === 'awd' ? <>
      {[5,30].map(y=><g key={y}>
        <rect x="10" y={y} width="10" height="14" rx="2"/><rect x="44" y={y} width="10" height="14" rx="2"/>
        <path d={'M20 '+(y+7)+'h24'} stroke="var(--orange)"/>
        <circle cx="32" cy={y+7} r="4" fill="#191c1f" stroke="var(--orange)"/>
      </g>)}
      <path d="M32 16v17" stroke="var(--orange)"/><path d="M14 23v3m36-3v3M25 3h14M25 46h14"/>
    </> : <>
      <rect x="8" y="6" width="48" height="30" rx="3"/><path d="M3 40h58l-3 4H6Z"/>
      <path d="M15 26h6l4-10 7 14 5-12 3 5h9" stroke="var(--orange)"/>
    </>}
  </svg>;
}

function shopInquiry(subject, part, detail, type = 'general') {
  return emailLink(subject + ' inquiry', type, `Name and contact info:\nVehicle and engine:\n${part}:\n${detail}:\nQuestions or goals:\n`);
}

const projectGuides = {
  viper: {
    image:'viper-9l', caption:'9.0 L Gen 5 Viper · MoTeC M150',
    title:'Viper V10 development',
    copy:'For a naturally aspirated V10, we look at how the heads and intake work together across the RPM range. For a turbo build, we also plan fuel delivery, boost control and engine protection.',
    links:[['Head & manifold porting','#airflow'],['Standalone ECU setup','#ecu'],['Viper prototypes','/new-products']],
  },
  corvette: {
    image:'c6z-lingenfelter', caption:'2008 Lingenfelter Z06 · 700 whp on motor',
    title:'C6 & C7 Corvette builds',
    copy:'A cammed C6 and a supercharged C7 Z06 ask different things of the calibration. We can work through idle quality and part-throttle response, check fuel delivery and refine the tune under load.',
    links:[['Hub dyno tuning','#hub'],['Fuel system review','#fuel'],['Engine assembly','#build']],
  },
  ford: {
    image:'f150-whipple', caption:'2021 F-150 · 3.0 L Whipple · 1,070 whp on the stock engine',
    title:'Mustang & F-150 builds',
    copy:'Planning a blower upgrade or refining an existing setup? Tell us the supercharger, pulley combination, fuel and drivetrain. We’ll review fuel capacity, torque control and the right dyno for the job.',
    links:[['Compare tuning options','#tuning'],['ECU diagnostics','#ecu'],['Injector testing','#fuel']],
  },
  other: {
    image:'chevy-ss', caption:'Supercharged Chevrolet SS · 1,200 whp',
    title:'Swaps & custom combinations',
    copy:'Start with the engine, controller and how you’ll use the car. We’ll help you sort out compatibility, choose supporting hardware and plan the first startup through final calibration.',
    links:[['Engine development','#build'],['ECU support','#ecu'],['Track support','#track']],
  },
};

function PlatformGuide() {
  const [selected, setSelected] = useState(platforms[0]);
  const project = projectGuides[selected.key];
  return <section id="platforms" className="sv-platforms" aria-labelledby="sv-plan-title">
    <div className="shell">
      <div className="sv-head">
        <h2 id="sv-plan-title">What are you building?</h2>
        <div className="sv-picker" role="group" aria-label="Choose a vehicle">
          {platforms.map(item => <button key={item.key} type="button" onClick={()=>setSelected(item)}
            aria-controls="sv-project" aria-pressed={item.key === selected.key}>{item.label}</button>)}
        </div>
      </div>
      <div className="sv-project" id="sv-project" aria-live="polite">
        <figure key={project.image}>
          <ShopPhoto id={project.image} />
          <figcaption>{project.caption}</figcaption>
        </figure>
        <div>
          <p className="work-label">Build planning</p>
          <h3>{project.title}</h3><p>{project.copy}</p>
          <div className="sv-options">{project.links.map(([label,href])=>
            <Action key={label} href={href}>{label}</Action>)}</div>
          <Action primary href={quoteLink(selected.key)}>Request a build quote</Action>
        </div>
      </div>
    </div>
  </section>;
}

export function Services() {
  return <div className="sv-page">
    <header className="sv-lead">
      <div className="shell">
        <div className="sv-art"><img src="/shop/camaro-ls3.jpg" alt="Burgundy 1968 Camaro with its rear hub connected to the EFItrix dyno" width="1672" height="941" /></div>
        <div className="sv-intro">
          <p className="work-label">EFItrix / Germansville, PA</p>
          <h1>Performance <em>services</em></h1>
          <p>From cylinder head porting to the final dyno pull, we build and tune around the way you drive.</p>
          <div className="page-links">
            <Action primary href={quoteLink()}>Request a quote</Action>
            <a className="text-link" href="#platforms">Plan your build <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <p className="sv-caption">1968 Camaro <span>/</span> LS3-based 416 CI street/race motor by EFItrix</p>
      </div>
    </header>
    <nav aria-label="Service categories" className="sv-nav">
      <div className="shell">
        <a href="#tuning">Tuning</a>
        <a href="#airflow">Porting</a>
        <a href="#ecu">ECU &amp; wiring</a>
        <a href="#fuel">Fuel systems</a>
        <a href="#build">Engine builds</a>
        <a href="#track">Track support</a>
      </div>
    </nav>
    <section className="shell sv-tuning" id="tuning" aria-labelledby="sv-tuning-title">
      <div className="sv-head">
        <h2 id="sv-tuning-title">Tuning options</h2>
        <Action href={requestLink(3)}>Get a 15-minute consultation</Action>
      </div>
      <div className="sv-grid">
        {tuningServices.map(([id,name,time,use,detail,action],i)=>
          <section key={id} id={id}>
            <div className="sv-symbol"><TuningIcon kind={id}/><span>{time}</span></div>
            <h3>{name}</h3><strong>{use}</strong>
            <p>{detail}</p>
            <Action href={requestLink(i)}>{action}</Action>
          </section>)}
      </div>
      <div className="sv-resources">
        <Action href="/equipment#dynos">Compare the dynos</Action>
        <Action href="/tuning-prep">Tuning prep checklist</Action>
        <Action href={requestLink(2).replace('#','&appointment=1#')}>Schedule a remote dyno session</Action>
      </div>
    </section>
    <PlatformGuide />
    <section className="shell page-body sv-shop" id="shop-services" aria-labelledby="shop-services-title">
      <div className="sv-head"><h2 id="shop-services-title">Shop &amp; track services</h2>
        <Action href="/our-work">See our work</Action>
      </div>
      <Rows entries={[
        ['airflow', 'Airflow & cylinder heads', 'We port cylinder heads and intake manifolds, then check airflow across the valve lift range on our SuperFlow SF-600. Send us the head casting, cam specs and intended RPM range so we can talk through your combination.', 'Email us about porting', shopInquiry('Porting and airflow', 'Cylinder head or intake', 'Cam specs and RPM range')],
        ['ecu', 'ECU strategy & diagnostics', 'When the throttle closes mid-pull, we look at what the driver requested, what the ECU allowed and which limit came into play. We work with factory controls and standalone systems including MoTeC, Haltech, FuelTech and Holley on torque management, boost control, flex fuel and engine protection.', 'Email us about ECU support', shopInquiry('ECU support', 'ECU and software', 'When the issue occurs', 'tuning')],
        ['wiring', 'Race car wiring', 'We wire race cars around the ECU, sensors and controls you run. Tell us what’s already in the car, what you’re adding and what the driver needs to control from the seat.', 'Email us about race car wiring', shopInquiry('Race car wiring', 'ECU, sensors and controls', 'Existing wiring and planned changes')],
        ['fuel', 'Injectors & fuel systems', 'One cylinder running lean can be a fuel delivery problem. We check injector flow and spray patterns side by side and review pump and injector capacity for the fuel you plan to run.', 'Email us about injector service', shopInquiry('Injector service', 'Injector part number and quantity', 'Current and planned fuel')],
        ['build', 'Engine builds & race car development', 'The gearing, fuel and way you use the car all influence where the engine needs to make torque. We plan around that RPM range, from component selection and rotating assembly balancing through assembly and calibration.', 'Email us about a build', shopInquiry('Engine build', 'Current parts', 'Intended use and timeframe')],
        ['track', 'Track & competition support', 'If the car falls flat coming out of the same corner every lap, tell us which corner and which gear. We can line up the driver’s notes with the logs, compare sessions and plan a change for the next outing.', 'Email us about track support', shopInquiry('Track support', 'Event and date', 'ECU and logging equipment')],
      ]} />
      <Next title="Ready to plan the next step?"><Action primary href={quoteLink()}>Request a quote</Action><Action href="/schedule">Schedule an appointment</Action></Next>
    </section>
  </div>;
}

export function Equipment() {
  return <>
    <section className="shell shop-lead">
      <div>
        <p className="eyebrow">Inside EFItrix / Germansville, PA</p>
        <h1>Equipment <br />&amp; facilities</h1>
        <p>A dyno pull shows where torque drops off. A flow bench can show where a port stops gaining airflow. An injector test can tell us whether one cylinder is getting less fuel. Each test answers a different question about your build.</p>
        <a className="text-link" href="#dynos">Compare the dynos <span aria-hidden="true">↓</span></a>
      </div>
      <figure className="shop-scene"><ShopPhoto id="viper-hub" first />
        <figcaption>Gen 5 Viper connected directly to our hub dyno</figcaption>
      </figure>
    </section>
    <div className="shell page-body equipment">
      <h2 id="dynos">Which dyno fits your build?</h2>
      <div className="dyno-options">
        <section id="hub">
          <p className="eyebrow">01 / Direct hub connection</p>
          <h3>High-capacity hub dyno</h3>
          <p>We bolt the dyno to the driven hubs in place of the wheels. That removes tire slip from the measurement so we can compare back-to-back pulls or hold a specific load to trace a hesitation.</p>
          <dl>
            <dt>Best fit</dt><dd>High-power or traction-limited cars</dd>
            <dt>Setup</dt><dd>Direct hub connection · rated at 2,500 hp and 250 mph</dd>
            <dt>Send us</dt><dd>Drivetrain, tire size and recent changes</dd>
          </dl>
          <Action href={requestLink(0)}>Request hub dyno tuning</Action>
        </section>
        <section id="awd">
          <p className="eyebrow">02 / All-wheel drive</p>
          <h3>Mustang MD500 chassis dyno</h3>
          <p>Both axles drive rollers with the wheels in place. We can test an AWD car in the shop and compare how it responds at the same point in a gear after a calibration change.</p>
          <dl>
            <dt>Best fit</dt><dd>All-wheel-drive vehicles, subject to fit</dd>
            <dt>Setup</dt><dd>Front and rear rollers · wheels installed</dd>
            <dt>Send us</dt><dd>AWD system, transmission and tire sizes front and rear</dd>
          </dl>
          <Action href={requestLink(1)}>Request AWD chassis dyno tuning</Action>
        </section>
      </div>
      <Action href={requestLink(3)}>Help me choose a dyno</Action>
      <section id="airflow" className="shop-feature">
        <figure className="shop-scene">
          <ShopPhoto id="gen5-intake" />
          <figcaption>Gen 5 Viper intake runner · Valve guide detail</figcaption>
        </figure>
        <div>
          <p className="eyebrow">Airflow development</p>
          <h2>SuperFlow SF-600 flow bench</h2>
          <p>The valve passes through mid-lift twice, once as it opens and again as it closes. We test the same port at several lifts before and after shaping it. That tells us whether a gain at peak lift came at the expense of airflow elsewhere in the range your cam actually uses.</p>
          <div className="page-links"><Action href="/our-work#cylinder-heads">See porting work</Action><Action href="/services#airflow">Airflow services</Action></div>
        </div>
      </section>
      <section className="shop-feature">
        <figure className="shop-scene">
          <ShopPhoto id="itb-parts" />
          <figcaption>Machined intake components for the Gen 3 Viper prototype</figcaption>
        </figure>
        <div>
          <p className="eyebrow">Engine development</p>
          <h2>From machining to assembly</h2>
          <p>On our Gen 3 Viper prototype, ten throttle bodies share space with two fuel rails and two banks of curved stacks. A trial assembly lets us check how the linkage moves and where the rails sit before the intake goes on the engine.</p>
          <div className="page-links"><Action href="/new-products#viper-itb">View the intake</Action><Action href="/our-work#engine-builds">Engine builds</Action></div>
        </div>
      </section>
      <h2 className="shop-support">Injector service &amp; shop tools</h2>
      <Rows entries={[
        ['injectors', 'ASNU injector testing', 'Two injectors can deliver the same volume and produce very different spray patterns. We check both on our ASNU bench, clean the set and compare each injector with the others. We service direct, port and side-feed injectors with 12–120 V drive capability.', 'Email us about injector testing', shopInquiry('Injector testing', 'Injector part number and quantity', 'Fuel and symptoms')],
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
        ['dyno-testing', 'Where did the runs split?', 'We line up the runs by engine speed and look for the first point where torque changes. Comparing boost, lambda, fuel pressure and timing at that point helps narrow down what to check next.', 'Compare dyno options', '/equipment#dynos'],
        ['head-testing', 'Did the port change help?', 'We compare the same port at the same valve lifts before and after a change. Looking across the lift range can reveal a loss lower in the curve even when peak airflow improves.', 'See the flow bench', '/equipment#airflow'],
        ['fuel-testing', 'Is one cylinder different?', 'A set of injectors can look fine at a glance. Comparing flow and spray patterns side by side can help identify a mismatch before changing the calibration.', 'See injector testing', '/equipment#injectors'],
      ]} />
      <Next title="Have a project in mind?"><Action primary href="/contact">Discuss your project</Action><Action href="https://www.instagram.com/efitrix_tuning">Follow @efitrix_tuning</Action></Next>
    </div>
  </>;
}

export function Contact() {
  return <>
    <Intro label="EFItrix / Germansville, Pennsylvania" title="Contact EFItrix">
      Use the tuning form for calibration and dyno time. For parts, porting or fuel pricing, choose an email option below. We typically respond within 24 hours.
    </Intro>
    <div className="shell page-body">
      <div className="page-links"><Action primary href="/schedule">Schedule an appointment</Action><Action href="tel:+14846331483">484-633-1483</Action><Action href={emailLink('General inquiry')}>{inbox.general}</Action><Action href="https://www.instagram.com/efitrix_tuning">@efitrix_tuning</Action></div>
      <Rows entries={[
        ['tuning', 'Tuning & dyno time', <>Go straight to the vehicle form for your service.
          <span className="fuel-contact-links">{['Hub dyno', 'Mustang MD500 AWD', 'Remote tuning', 'Help me choose'].map((label, i) =>
            <a key={label} className="inline-action" href={requestLink(i)}>{label}</a>)}</span></>],
        ['fuels', 'Race fuels', <>Choose a brand to open a quote email. Include your current fuel, vehicle and quantity.
          <span className="fuel-contact-links">
            <a className="inline-action" href={fuelEmail('Request a Fuel Factory quote', 'Fuel Factory')}>Request a Fuel Factory quote</a>
            <a className="inline-action" href={fuelEmail('Request a VP quote', 'VP')}>Request a VP quote</a>
          </span>
          Need help choosing? See <a className="inline-action" href="/fuel-factory#fuel-support">Fuel Factory</a> or <a className="inline-action" href="/race-fuels/vp#fuel-support">VP Racing Fuels</a>.
        </>],
        ['shop', 'Shop services & partnerships', 'For airflow work, injector service, build planning or a vendor inquiry, include your name, contact information and what you’d like to discuss.', 'Email EFItrix', shopInquiry('Shop services', 'Parts or services needed', 'Timing')],
      ]} />
    </div>
  </>;
}

export function About() {
  return <>
    <Intro label="Germansville, Pennsylvania" title="About EFItrix" banner="about">
      You can feel the quality of a tune in the first inch of throttle travel. Ryan Wilson learned that at 17, behind the wheel of a car he built with both a supercharger and a turbocharger — a combination many professional tuners at the time considered untunable.
    </Intro>
    <div className="shell page-body about-story">
      <section className="shop-feature">
        <figure className="shop-scene">
          <ShopPhoto id="viper-9l" />
          <figcaption>EFItrix 9.0-liter Gen 5 Viper · MoTeC M150 on the hub dyno</figcaption>
        </figure>
        <div>
          <p className="eyebrow">Ryan Wilson / Owner &amp; lead calibrator</p>
          <h2>How a passion for innovation became a career</h2>
          <p>Ryan wanted his twin-charged car to drive smoothly around town and hold up under full power. Most tuners passed on the combination, and even after several attempts, he still didn’t have a tune that could do both. That’s one reason he decided to learn the craft himself.</p>
          <p>Over the years, Ryan took every HP Tuners course he could get his hands on and trained in person on standalone ECUs. He put those lessons to work designing, building and tuning his own systems.</p>
          <p>Today, Ryan brings 21 years of experience to EFItrix. His work ranges from calibrating street cars after a Displacement on Demand (DOD) delete to tuning race cars making 2,000 whp. He works with MoTeC, Haltech, FuelTech and Holley engine management systems.</p>
          <Action href="/our-work#dyno-cars">See the cars on the dyno</Action>
        </div>
      </section>
      <section className="shop-feature">
        <figure className="shop-scene">
          <ShopPhoto id="gen3-exhaust" />
          <figcaption>Gen 3 Viper cylinder head · Finished exhaust port</figcaption>
        </figure>
        <div>
          <p className="eyebrow">Tuning &amp; airflow research</p>
          <h2>Why the shape of a port matters</h2>
          <p>Before EFItrix, Ryan worked in powersports machine shops. That hands-on experience and his background in fluid dynamics come together at the flow bench.</p>
          <p>A change around a valve guide can help flow when the valve is wide open and cost flow as it starts to lift. That’s why we compare the same port at several valve lifts before and after a change.</p>
          <p>That twin-charged car still shapes how Ryan approaches a tune. How the car responds when you ease into the throttle matters just as much as what happens when you put your foot down.</p>
          <div className="page-links"><Action href="/our-work#cylinder-heads">See the port work</Action><Action href="/request-tune">Tell us about your car</Action></div>
        </div>
      </section>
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
