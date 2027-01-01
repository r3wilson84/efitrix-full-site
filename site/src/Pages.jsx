import React, { useState } from 'react';
import { WaiverDemo } from './WaiverPreview.jsx';
import { ShopPhoto, WorkGallery } from './ShopGallery.jsx';
import { windowLabel } from './shop-hours.mjs';
import { FuelInquiry } from './RaceFuels.jsx';
import Photo from './Photo.jsx';
import { sessions, options, prepGroups } from './prep.mjs';
import './tuning-guide.css';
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

function Rows({ entries, examples = {} }) {
  return <div className="detail-list">{entries.map(([id, title, copy, label, href], i) =>
    <section className="detail-row" id={id} key={id}>
      <div><span className="process-number">0{i + 1}</span><h2>{title}</h2></div>
      <div><p>{copy}</p>{href && <Action href={href}>{label}</Action>}</div>
      {examples[id]}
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
    image:'gen3-motec', caption:'Gen 3 Viper · Naturally aspirated · MoTeC',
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
    image:'gt500', caption:'Shelby GT500 · 900 whp on the factory ECU',
    title:'Mustang & F-150 builds',
    copy:'Planning a blower upgrade or refining an existing setup? Tell us the supercharger, pulley combination, fuel and drivetrain. We’ll review fuel capacity, torque control and the right dyno for the job.',
    links:[['Compare tuning options','#tuning'],['ECU diagnostics','#ecu'],['Injector testing','#fuel']],
  },
  other: {
    image:'monte-carlo', caption:'Monte Carlo · 413 CI LS3 · P-1SC · 6L80',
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
          <p>Book dyno time, plan an engine build or get a quote for porting, race car wiring and ECU setup.</p>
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
      <Rows examples={{
        build: <figure className="sv-engine">
          <ShopPhoto id="gen2-turbo" />
          <figcaption>Twin-turbo Gen 2 Viper <span>V10 short block during assembly</span></figcaption>
        </figure>
      }} entries={[
        ['airflow', 'Airflow & cylinder heads', 'We port cylinder heads and intake manifolds, then check airflow across the valve lift range on our SuperFlow SF-600. Send us the head casting, cam specs and intended RPM range so we can talk through your combination.', 'Email us about porting', shopInquiry('Porting and airflow', 'Cylinder head or intake', 'Cam specs and RPM range')],
        ['ecu', 'ECU strategy & diagnostics', 'When the throttle closes mid-pull, we look at what the driver requested, what the ECU allowed and which limit came into play. We work with factory controls and standalone systems including MoTeC, Haltech, FuelTech and Holley on torque management, boost control, flex fuel and engine protection.', 'Email us about ECU support', shopInquiry('ECU support', 'ECU and software', 'When the issue occurs', 'tuning')],
        ['wiring', 'Race car wiring', 'We wire race cars around the ECU, sensors and controls you run. Tell us what’s already in the car, what you’re adding and what the driver needs to control from the seat.', 'Email us about race car wiring', shopInquiry('Race car wiring', 'ECU, sensors and controls', 'Existing wiring and planned changes')],
        ['fuel', 'Injectors & fuel systems', 'One cylinder running lean can be a fuel delivery problem. We check injector flow and spray patterns side by side and review pump and injector capacity for the fuel you plan to run.', 'Email us about injector service', shopInquiry('Injector service', 'Injector part number and quantity', 'Current and planned fuel')],
        ['build', 'Engine builds & race car development', 'The gearing, fuel and way you use the car all influence where the engine needs to make torque. We plan around that RPM range, from component selection and rotating assembly balancing through assembly and calibration.', 'Email us about a build', shopInquiry('Engine build', 'Current parts', 'Intended use and timeframe')],
        ['track', 'Track & competition support', 'If the car falls flat coming out of the same corner every lap, tell us which corner and which gear. We can line up the driver’s notes with the logs, compare sessions and plan a change for the next outing.', 'Email us about track support', shopInquiry('Track support', 'Event and date', 'ECU and logging equipment')],
      ]} />
      <Next title="Have a build in mind?"><Action primary href={quoteLink()}>Request a quote</Action><Action href="/schedule">Schedule an appointment</Action></Next>
    </section>
  </div>;
}

function DynoDrawing({ awd }) {
  return <svg className="eq-drawing" viewBox="0 0 490 174" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
    <path stroke="#667179" strokeWidth="1" d="M12 137h466M26 141h438"/>
    <path stroke="#636d74" strokeWidth="1" strokeDasharray="3 6" d="M112 18v140M374 18v140M12 103h466"/>
    <path fill="#222a30" d="M32 68l-5-9h43l8 4 40-9 55-21q14-5 44-5l35 1q18 1 33 9l58 31 53 6q24 3 42 11l15 8 4 15-2 9 10 4-2 4h-51l-1-23a37 37 0 00-74 0v22H149v-22a37 37 0 00-74 0v18l-37-8-10-8 4-13-2-8 5-11z"/>
    <path fill="#0f1418" d="M122 63l55-25q10-5 35-5l37 1q14 0 29 8l49 27-118-2z"/>
    <path stroke="#9eacb3" d="M181 37l-16 28m26-30-10 30m135 4-1 13-12 34H187l-8-22 2-28m-149 9 127-3 135 8 49-11m-182 53h159m-34-9 25-14 12-2-9 15zM191 79h14m206 17 31 1 8-4-21-7-25-3zM35 80h29l-7 9H33m-4 14 43 8m347-5 29-3-5 13h-22z"/>
    <path fill="#11161a" d="M294 67l-6-9 3-3 14 1 4 7-4 3 6 5h-7z"/>
    {[112,374].map((x,i) => <g key={x} transform={'translate('+x+' 103)'}>
      {awd || i===1 ? <>
        <circle r="33" fill="#101417" /><circle r="25" stroke="#95a3ac" />
        <circle r="20" stroke="#4d5b63" />
        {Array.from({length:5},(_,j)=><path key={j} transform={'rotate('+j*72+')'} stroke="#8c999f" d="M-3-6l-3-18m7 18 9-16"/>)}
        <circle r="6" />
      </> : <g stroke="#ff863f">
        <path fill="#33241d" d="M-42-22h79l8 10v39h-87z" />
        <path d="M-41 20h85M-32-14v25m5-25v25m5-25v25m45-25v25m5-25v25m5-25v25" />
        <circle r="16" fill="#171b1f"/><circle r="10"/><circle r="4" fill="#ff792e"/>
        <path d="M-36 28v5h9v-5m51 0v5h9v-5M-43 9c-15 2-2 22-32 23H-94" />
      </g>}
      {awd && <g stroke="#ff863f" fill="#33241d">
        <path d="M-39 35v17h78V35" />
        {[-21,21].map(dx=><g key={dx}><circle cx={dx} cy="40" r="11" /><circle cx={dx} cy="40" r="5"/></g>)}
      </g>}
    </g>)}
    <path stroke="#ff863f" strokeWidth="2.5" d={awd?'M72 154h80m182 0h80':'M63 38h39l10 10v27'} />
    {!awd && <circle cx="112" cy="76" r="3" stroke="none" fill="#ff863f" />}
  </svg>;
}

function InjectorDrawing() {
  return <svg className="eq-spray" viewBox="0 0 460 260" aria-hidden="true" stroke="#d1dade" strokeWidth="1.6" fill="#20282d" strokeLinejoin="round">
    <defs>
      <linearGradient id="eq-fuel" x2="0" y2="1"><stop stopColor="#ff8d42" stopOpacity=".48"/><stop offset="1" stopColor="#f06a24" stopOpacity="0"/></linearGradient>
    </defs>
    {[112,230,348].map(x=><g key={x} transform={'translate('+x+' 14)'}>
      <path stroke="#69767e" strokeDasharray="3 6" d="M0 0v234"/>
      <path d="M-12 13h24v35h-24zm-7 34h38v50h-38zM-12 98h24v26h-24zm4 26h16v10H-8zM16 57l18-17 11 12-25 27z" />
      <path d="M-15 20h30v7h-30zm0 90h30v7h-30z" fill="#483322" stroke="#ff883b"/>
      <path d="M-13 55h26m-26 5h26m-26 29h26m-21-20v13m-7-46h29m-17 67h6" stroke="#89979e"/>
      <path d="M-3 135l-48 95H51L3 135z" fill="url(#eq-fuel)" stroke="none"/>
      {Array.from({length:13},(_,i)=><path key={i} stroke="#ff984d" strokeWidth={1+i%2*.4} strokeDasharray={'1 '+(3+i%3)} strokeDashoffset={i} d={'M0 135l'+((i-6)*8)+' '+(88-i%4*4)}/>)}
    </g>)}
  </svg>;
}

function TestPhotos({ title, views }) {
  const [index, setIndex] = useState(0);
  const [id, , caption] = views[index];
  return <figure className="eq-photos">
    <ShopPhoto key={id} id={id} />
    <figcaption>
      <div className="eq-angles" role="group" aria-label={title}>
        {views.map(([key, label], i) => <button key={key} type="button" aria-pressed={index===i} onClick={()=>setIndex(i)}>{label}</button>)}
      </div>
      <p aria-live="polite">{caption}</p>
    </figcaption>
  </figure>;
}

export function Equipment() {
  return <div className="eq-page">
    <section className="eq-hero">
      <div className="shell">
        <div className="eq-photo">
          <ShopPhoto id="blue-gen2" first />
        </div>
        <div className="eq-title">
          <p className="work-label">Inside EFItrix</p>
          <h1>Equipment <em>&amp; facilities</em></h1>
          <p>How much power reaches the hubs? Where does airflow taper off? Is one injector short on fuel? Here’s how we find out.</p>
          <div className="page-links"><a className="button primary" href="#dynos">Compare dynos <span aria-hidden="true">↓</span></a><Action href="/tuning-prep">Plan your visit</Action></div>
        </div>
        <div className="eq-reading"><strong>Gen 2 <small>Viper</small></strong><span>Heads &amp; cam · Factory ECU</span></div>
      </div>
    </section>
    <nav aria-label="Equipment sections" className="eq-nav">
      <div className="shell">
        {[['dynos','Dyno testing'],['airflow','Flow bench'],['injectors','Injector testing'],['development','Engine development']].map(([id,name],i)=>
          <a key={id} href={'#'+id}><span aria-hidden="true">0{i+1}</span>{name}</a>)}
      </div>
    </nav>
    <section className="shell eq-dynos" id="dynos" aria-labelledby="eq-compare">
      <div className="eq-heading"><h2 id="eq-compare">Which dyno fits your build?</h2></div>
      <div className="eq-pair">
        <section id="hub">
          <div className="eq-grid"><DynoDrawing /></div>
          <div className="eq-facts">
            <p className="work-label">Direct to the hubs</p>
            <h3>Hub dyno</h3>
            <p>When the tires spin on a roller, it’s hard to tell what a tuning change accomplished. We remove the driven wheels and bolt the dyno to the hubs so we can compare pulls without tire slip.</p>
            <dl>
              <dt>Best fit</dt><dd>High-power or traction-limited cars</dd>
              <dt>Dyno rating</dt><dd>2,500 hp · 250 mph</dd>
              <dt>Tell us</dt><dd>Drivetrain, tire size and recent changes</dd>
            </dl>
            <Action href={requestLink(0)}>Request hub dyno tuning</Action>
          </div>
        </section>
        <section id="awd">
          <div className="eq-grid"><DynoDrawing awd /></div>
          <div className="eq-facts">
            <p className="work-label">All-wheel drive</p>
            <h3>Mustang MD500 chassis dyno</h3>
            <p>All four wheels stay on the car. Both axles turn rollers so we can compare the car’s response in the same gear, at the same RPM, before and after a calibration change.</p>
            <dl>
              <dt>Best fit</dt><dd>AWD vehicles, subject to fit</dd>
              <dt>Setup</dt><dd>Front and rear rollers</dd>
              <dt>Tell us</dt><dd>AWD system, transmission and tire sizes</dd>
            </dl>
            <Action href={requestLink(1)}>Request AWD chassis dyno tuning</Action>
          </div>
        </section>
      </div>
      <aside className="eq-help">
        <figure><ShopPhoto id="viper-hub" /><figcaption>Gen 5 Viper · Hub dyno</figcaption></figure>
        <div><h3>Unsure which setup fits?</h3>
          <p>Send the year, make, model and drivetrain. We’ll check fitment with you before you schedule.</p>
        </div>
        <Action href={requestLink(3)}>Help me choose</Action>
      </aside>
    </section>
    <section id="airflow" className="eq-band">
      <div className="shell eq-feature">
        <TestPhotos title="Gen 5 Viper cylinder head views" views={[
          ['gen5-intake','Intake','Gen 5 Viper · Intake runner at the valve guide'],
          ['gen5-exhaust-runner','Exhaust','Gen 5 Viper · Exhaust runner viewed from the flange'],
          ['gen5-exhaust-chamber','Chamber','Gen 5 Viper · Exhaust port from the combustion chamber'],
        ]}/>
        <div className="eq-copy">
          <p className="work-label">Cylinder head testing</p>
          <h2>SuperFlow SF-600 <br/>flow bench</h2>
          <p>A valve passes through mid-lift twice, once on the way open and again as it closes. A port that flows more air at full lift can still lose flow in the middle.</p>
          <p>We measure the same port at several valve lifts before and after shaping it, then compare the results across the range your cam uses.</p>
          <div className="page-links"><Action href="/our-work#cylinder-heads">See porting work</Action><Action href="/services#airflow">Airflow services</Action></div>
        </div>
      </div>
    </section>
    <section className="shell eq-feature eq-injection" id="injectors">
      <div className="eq-copy">
        <p className="work-label">Fuel delivery</p>
        <h2>ASNU injector testing</h2>
        <p>Two injectors can deliver the same volume of fuel with very different spray patterns. We compare both across the set, clean the injectors and check them again.</p>
        <p>We test direct, port and side-feed injectors with 12–120 V drive capability. Send the part number, quantity and fuel type so we can confirm your setup.</p>
        <div className="page-links"><Action href={shopInquiry('Injector testing', 'Injector part number and quantity', 'Fuel and symptoms')}>Ask about injector testing</Action></div>
      </div>
      <div className="eq-grid"><InjectorDrawing /></div>
    </section>
    <section id="development" className="eq-band">
      <div className="shell eq-feature">
        <TestPhotos title="Gen 3 Viper intake assembly views" views={[
          ['itb-parts','Machining','Gen 3 Viper · Machined runners and throttle bodies'],
          ['itb-throttles','Linkage','Gen 3 Viper · Throttle plates and linkage'],
          ['itb-assembly','Assembly','Gen 3 Viper · Curved stacks and fuel rails in place'],
        ]}/>
        <div className="eq-copy">
          <p className="work-label">Engine development</p>
          <h2>Fitting ten throttles <br/>to a Viper V10</h2>
          <p>Our Gen 3 Viper prototype puts ten individual throttle bodies between two fuel rails. With the curved stacks in place, we check how the linkage travels and how much clearance it has around the rails.</p>
          <div className="page-links"><Action href="/new-products#viper-itb">Explore the intake</Action><Action href="/our-work#engine-builds">Engine builds</Action></div>
        </div>
      </div>
    </section>
    <section className="shell eq-tools">
      <h2>Parts preparation &amp; marking</h2>
      <div>
        <section id="ultrasonic"><h3>Ultrasonic cleaning</h3><p>We clean carbon and oil residue from small parts and the internal passages of injectors and housings.</p></section>
        <section id="hot-tank"><h3>Industrial hot tank</h3><p>Blocks, heads and large castings go through the hot tank to remove oil, grease and gasket residue before inspection or machining.</p></section>
        <section id="laser"><h3>50 W fiber laser</h3><p>We use our xTool laser to mark timing references, part numbers and team logos on steel and aluminum.</p></section>
      </div>
      <Next title="Planning a dyno visit?"><Action primary href="/tuning-prep">Review the checklist</Action><Action href="/dyno">Dyno waiver</Action></Next>
    </section>
  </div>;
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

const contactIcons = {
  phone: 'M5 3H3a1 1 0 0 0-1 1c0 9.94 8.06 18 18 18a1 1 0 0 0 1-1v-4l-5-2-2 2a16 16 0 0 1-7-7l2-2-2-5H5Z',
  email: 'M2 5h20v14H2z M2 6l10 8L22 6',
  time: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M12 6v6l4 2',
  calendar: 'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h.1M7 17h2m3 0h2',
  camera: 'M8 2h8q6 0 6 6v8q0 6-6 6H8q-6 0-6-6V8q0-6 6-6Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M17.5 6.5h.1',
  tuning: 'M3 18a10 10 0 1 1 18 0H3Z M12 14l5-6 M5 12h1m6-7v2m6 5h1',
  shop: 'M14 7l3 3 5-5a6 6 0 0 1-8 8L6 21a2.1 2.1 0 0 1-3-3l8-8a6 6 0 0 1 8-8Z',
  fuels: 'M3 21h11M5 21V3h8v18M5 10h8M13 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V8l-4-4m1 1v4h3',
  partners: 'M3 4h18v13H9l-5 4v-4H3Z M7 9h10m-10 4h6',
};

function ContactIcon({ type }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={contactIcons[type]} />
  </svg>;
}

function ContactTopic({ id, title, children }) {
  const anchor = location.hash.slice(1);
  return <details id={id} open={anchor === id || (!anchor && id === 'tuning')}>
    <summary><ContactIcon type={id} />{title}<span aria-hidden="true" /></summary>
    <div className="reach-options">{children}</div>
  </details>;
}

export function Contact() {
  const [fuelBrand, setFuelBrand] = useState('');
  return <div className="reach">
    <section className="reach-hero">
      <div className="shell">
        <div className="reach-photo"><ShopPhoto id="gen4-nitrous" first /></div>
        <div className="reach-copy">
          <p className="work-label">Germansville, Pennsylvania</p>
          <h1>Contact <em>EFItrix</em></h1>
          <p>For a build or tuning question, include the year, make, model and what you want the car to do. For race fuel, send the blend, quantity and pickup date.</p>
          <div className="reach-direct">
            <a className="button primary" href="tel:+14846331483"><ContactIcon type="phone" />484-633-1483</a>
            <a className="button" href={emailLink('General inquiry')}><ContactIcon type="email" />{inbox.general}</a>
          </div>
        </div>
      </div>
    </section>

    <div className="reach-strip"><div className="shell">
      <div><ContactIcon type="time" /><div><span>Typical reply time</span>Within 24 hours</div></div>
      <div><ContactIcon type="calendar" /><div><span>Appointment start times</span>{windowLabel}</div></div>
      <a href="https://www.instagram.com/efitrix_tuning" target="_blank" rel="noreferrer">
        <ContactIcon type="camera" /><div><span>Follow the shop</span>@efitrix_tuning ↗</div>
      </a>
    </div></div>

    <div className="shell reach-body">
      <section aria-labelledby="contact-topics">
        <p className="work-label">Talk to the shop</p>
        <h2 id="contact-topics">How can we help?</h2>
        <ContactTopic id="tuning" title="Tuning & dyno time">
          <p>Choose your session to see available start times. If you’re still deciding, we can talk through your setup first.</p>
          <div className="reach-routes">
            {['Hub dyno','Mustang MD500 AWD','Remote tuning','15-minute consultation'].map((label,i) =>
              <Action key={label} href={requestLink(i)}>{label}</Action>)}
          </div>
        </ContactTopic>
        <ContactTopic id="shop" title="Builds, parts & shop services">
          <p>For an estimate, include your current parts, goals and timeline. For a technical question, email us the details and any photos that help explain the job.</p>
          <div className="reach-routes">
            <Action href={quoteLink()}>Request a quote</Action>
            <Action href={shopInquiry('Shop services', 'Parts or services needed', 'Timing')}>Email the shop</Action>
          </div>
        </ContactTopic>
        <ContactTopic id="fuels" title="Race fuel availability & pricing">
          <p>Check stock for your next event or email us for pricing. We’ll confirm the quantity and pickup timing with you.</p>
          {[
            ['Fuel Factory', '/fuel-factory', fuelEmail('Request a Fuel Factory quote', 'Fuel Factory')],
            ['VP', '/race-fuels/vp', fuelEmail('Request a VP quote', 'VP')],
          ].map(([brand, path, quote]) => <div className="reach-brand" key={brand}>
            <a href={path + '#fuel-support'}>{brand === 'VP' ? 'VP Racing Fuels' : brand} →</a>
            <button type="button" aria-haspopup="dialog" aria-label={'Check ' + brand + ' availability'} onClick={()=>setFuelBrand(brand)}>Check availability</button>
            <a href={quote} aria-label={'Request a ' + brand + ' quote'}>Email for pricing ↗</a>
          </div>)}
        </ContactTopic>
        <ContactTopic id="partners" title="Vendors & partnerships">
          <p>Tell us about your company, what you make and how you’d like to work together.</p>
          <Action href={emailLink('Vendor or partnership inquiry', 'general', 'Name and company:\nWebsite:\nContact information:\nHow we could work together:\n')}>Email EFItrix</Action>
        </ContactTopic>
      </section>

      <aside aria-labelledby="contact-visit">
        <p className="work-label">Appointments</p>
        <h2 id="contact-visit">Plan your visit</h2>
        <p>Wait for confirmation before heading to the shop. If you’re bringing a trailer, contact us first so we can plan where to unload.</p>
        <Action href="/schedule" primary>Schedule an appointment</Action>
        <div className="reach-visit">
          <Action href="/customer-portal">Open customer portal</Action>
          <Action href="/schedule?visit=change#visit-panel">Reschedule or cancel</Action>
          <Action href="/tuning-prep">Tuning prep checklist</Action>
          <Action href="/dyno">Dyno waiver &amp; paperwork</Action>
            <Action href="/faq">Shop FAQ</Action>
        </div>
      </aside>
    </div>
    {fuelBrand && <FuelInquiry brand={fuelBrand} close={()=>setFuelBrand('')} />}
  </div>;
}

const shopStories = [
  {
    label: 'Machine shop', image: 'lt4-bore', caption: 'LT4 · Cylinder wall after honing',
    title: 'Inside an LT4 cylinder',
    copy: 'Look closely at the cylinder wall and you can see two sets of fine lines crossing each other. Honing leaves that pattern to hold oil where the rings travel. The ring manufacturer’s finish specifications help guide that last machining step.',
    href: '/our-work#engine-builds', link: 'See engine builds',
  },
  {
    label: 'Flow bench', image: 'gen3-exhaust', caption: 'Gen 3 Viper · Finished exhaust port',
    title: 'Why the shape of a port matters',
    copy: 'A change around the valve guide can help airflow when the valve is wide open and cost flow as it starts to lift. We check the same port at several valve lifts before and after shaping it to see where the change helped.',
    href: '/our-work#cylinder-heads', link: 'See the port work',
  },
  {
    label: 'Dyno', image: 'gen2-silver', caption: 'Gen 2 Viper · Hub dyno tuning',
    title: 'The first inch of throttle',
    copy: 'The lesson from Ryan’s twin-charged car still applies. A car can make a strong pull and stumble the moment you ease back into the throttle. We use the hub dyno to hold the engine under load and work through that transition.',
    href: '/our-work#dyno-cars', link: 'See the cars on the dyno',
  },
];

function ShopStories() {
  const [index, setIndex] = useState(1);
  const story = shopStories[index];
  return <section className="bio-practice" aria-labelledby="shop-story-title">
    <div className="shell">
      <p className="work-label">Tuning &amp; airflow research</p>
      <h2 id="shop-story-title">From the machine shop to the dyno</h2>
      <div className="bio-choices" role="group" aria-label="Explore the work">
        {shopStories.map(({label}, i) =>
          <button key={label} type="button" aria-pressed={index===i} aria-controls="shop-story" onClick={()=>setIndex(i)}>{label}</button>)}
      </div>
      <div className="bio-example" id="shop-story" aria-live="polite" aria-atomic="true">
        <figure>
          <ShopPhoto key={story.image} id={story.image} />
          <figcaption>{story.caption}</figcaption>
        </figure>
        <div>
          <h3>{story.title}</h3>
          <p>{story.copy}</p>
          <Action href={story.href}>{story.link}</Action>
        </div>
      </div>
    </div>
  </section>;
}

export function About() {
  return <div className="bio-page">
    <section className="bio-hero">
      <div className="shell">
        <div className="bio-art"><Photo src="/images/banners/about-banner.png" sizes="(max-width: 700px) 100vw, 68vw" /></div>
        <div className="bio-lead">
          <p className="work-label">Germansville, Pennsylvania</p>
          <h1>About <em>EFItrix</em></h1>
          <p className="bio-opening">You can feel the quality of a tune in the first inch of throttle travel.</p>
          <p>Ryan Wilson learned that at 17, behind the wheel of a car he built with both a supercharger and a turbocharger — a combination many professional tuners at the time considered untunable.</p>
          <a className="text-link" href="#ryan">Read Ryan’s story <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
    <section className="shell bio-owner" id="ryan" aria-labelledby="ryan-story">
      <div>
        <p className="work-label">Ryan Wilson <span>Owner &amp; lead calibrator</span></p>
        <h2 id="ryan-story">How a passion for innovation <em>became a career</em></h2>
        <p>Ryan wanted his twin-charged car to drive smoothly around town and hold up under full power. Most tuners passed on the combination. After several attempts, he still didn’t have a tune that could do both. That’s one reason he decided to learn the craft himself.</p>
        <p>He took every HP Tuners course he could get his hands on and trained in person on standalone ECUs. Designing and tuning his own systems gave him a place to put those lessons to work.</p>
        <p>Today, Ryan brings 21 years of experience to EFItrix, drawing on his background in fluid dynamics and his earlier career in powersports machine shops. His work ranges from tuning street cars after a Displacement on Demand (DOD) delete to calibrating 2,000 whp race cars running MoTeC, Haltech, FuelTech or Holley systems.</p>
      </div>
      <figure>
        <ShopPhoto id="two-snakes" first />
        <figcaption>
          <strong>A couple of snakes in for tunes</strong>
          <span>Shelby GT500 and Dodge Viper · Germansville, PA</span>
        </figcaption>
      </figure>
    </section>
    <ShopStories />
    <section className="shell bio-close">
      <h2>Tell us about your car</h2>
      <div className="page-links">
        <Action primary href="/request-tune">Request a tune</Action>
        <Action href="/our-work">Our work</Action>
        <Action href="/equipment">Shop equipment</Action>
      </div>
    </section>
  </div>;
}

const guides = {
  prep: { path: '/tuning-prep', label: 'Tuning prep', icon: 'shop', title: 'Tuning prep', accent: 'checklist',
    intro: 'Select your session and engine setup to tailor the checklist. Check items off on your phone or print a copy for the garage.' },
  waiver: { path: '/dyno', label: 'Dyno waiver', icon: 'tuning', title: 'Dyno', accent: 'waiver', art: 'dyno-waiver',
    intro: 'Use the same waiver for a hub dyno or Mustang MD500 AWD session. Choose the dyno that matches your appointment.' },
  emissions: { path: '/emissions', label: 'Emissions', icon: 'fuels', title: 'Emissions &', accent: 'compliance', art: 'emissions',
    intro: 'Before you order parts or book a tune, tell us where you drive, what’s on the car and what you want to change.' },
};

function TuningGuide({ page, children }) {
  const guide = guides[page];
  return <div className={'guide guide-' + page}>
    <header className="guide-hero">
      <div className="shell">
        <div className="guide-image" aria-hidden="true">
          {guide.art ? <Photo src={'/images/banners/' + guide.art + '-banner.png'} sizes="(max-width: 700px) 100vw, 68vw" />
            : <ShopPhoto id="chevy-ss" first />}
        </div>
        <div className="guide-copy">
          <p className="work-label">Before your tune</p>
          <h1>{guide.title} <em>{guide.accent}</em></h1>
          <p>{guide.intro}</p>
        </div>
      </div>
    </header>
    <nav aria-label="Tuning resources" className="guide-links">
      <div className="shell">{Object.entries(guides).map(([key, item]) =>
        <a href={item.path} key={key} aria-current={key === page ? 'page' : undefined}>
          <ContactIcon type={item.icon} />{item.label}
        </a>)}</div>
    </nav>
    <div className="shell guide-content">{children}</div>
  </div>;
}

export function Waiver() {
  const demo=new URLSearchParams(location.search).get('demo');
  if(demo==='sign'||demo==='shop')return <WaiverDemo shop={demo==='shop'}/>;
  return <TuningGuide page="waiver">
    <section className="waiver-download" id="waiver">
      <div>
        <p className="work-label">Hub &amp; AWD chassis dynos</p>
        <h2>Review the waiver</h2>
        <p>See how the waiver fits into your build sheet. Try a sample signature, then view the copy attached to a fictional appointment.</p>
        <small>Review draft only. No real signatures or bookings.</small>
      </div>
      <div className="guide-actions">
        <a className="button primary" href="/dyno?demo=sign">Try electronic signing <span aria-hidden="true">→</span></a>
        <a className="text-link" href="/shop/efitrix-dyno-waiver.pdf" download>Download waiver (PDF) <span aria-hidden="true">↓</span></a>
        <a className="text-link" href="/shop/efitrix-dyno-waiver.pdf" target="_blank" rel="noopener">View PDF in a new tab <span aria-hidden="true">↗</span></a>
      </div>
    </section>
    <div className="paperwork">
      <section id="hub-waiver">
        <div className="eq-grid"><DynoDrawing /></div>
        <p className="work-label">Direct to the hubs</p>
        <h2>Hub dyno</h2>
        <p>We remove the drive wheels and connect the dyno directly to the hubs. Tell us about any changes to the hubs, studs or wheel hardware.</p>
      </section>
      <section id="awd-paperwork">
        <div className="eq-grid"><DynoDrawing awd /></div>
        <p className="work-label">All four wheels on rollers</p>
        <h2>AWD chassis dyno</h2>
        <p>The wheels stay on for the Mustang MD500. Tell us your front and rear tire sizes and flag any tire damage or changes to the AWD system.</p>
      </section>
    </div>
    <Next title="Which dyno fits your build?">
      <Action href="/equipment#dynos">Compare dynos</Action><Action href="/tuning-prep">Prep checklist</Action><Action href="/request-tune">Request a tune</Action>
    </Next>
  </TuningGuide>;
}

const vehicleUses = [
  { name: 'Street', heading: 'Street-driven vehicles',
    copy: 'Tell us where the vehicle is registered and what’s changed since the factory calibration. Include any warning lights or inspection issues, even if the car runs well.',
    prompt: 'Registration state and county:\nWarning lights or inspection concerns:' },
  { name: 'Street & track', heading: 'Street cars that see track time',
    copy: 'If you drive it to the track, tell us about the trip there as well as the passes you make. Include the fuel and hardware you use in each setting and where the car is registered.',
    prompt: 'Registration state and county:\nStreet setup and fuel:\nTrack setup and fuel:' },
  { name: 'Competition', heading: 'Dedicated competition vehicles',
    copy: 'Tell us whether the car was built for competition or started as a road vehicle. Include the class you run, the relevant rules and any history of street use.',
    prompt: 'Original vehicle use and registration history:\nSeries, class and rulebook link:' },
];

function GuidePicker({ choices, value, onChange, label }) {
  return <div className="guide-picker" role="group" aria-label={label}>
    {choices.map((item, i) => <button type="button" key={item} onClick={() => onChange(i)} aria-pressed={value === i}>{item}</button>)}
  </div>;
}

export function Emissions() {
  const [selected, select] = useState(0);
  const use = vehicleUses[selected];
  const href = emailLink('Emissions and tuning inquiry / ' + use.name, 'tuning',
    'I’d like to discuss my build before scheduling a tune.\n\nVehicle use: ' + use.name +
    '\nYear, make and model:\nEngine and ECU:\nCurrent modifications and emissions equipment:\n' +
    use.prompt + '\nPlanned changes and goals:\n');
  return <TuningGuide page="emissions">
    <div className="guide-columns">
      <section className="use-select">
        <h2>How do you use the car?</h2>
        <GuidePicker choices={vehicleUses.map(item => item.name)} value={selected} onChange={select} label="Vehicle use" />
        <div aria-live="polite">
          <h3>{use.heading}</h3><p>{use.copy}</p>
        </div>
        <div className="guide-actions">
          <a className="button primary" href={href}>Discuss my setup <ContactIcon type="email" /></a>
          <Action href="/contact">Contact the shop</Action>
        </div>
        <small>Opens an email draft with questions for your build.</small>
      </section>
      <aside className="guide-note">
        <p className="work-label">Before you buy parts</p>
        <h3>Check the application</h3>
        <p>Federal law prohibits tampering with emissions controls on covered vehicles. A “competition only” label doesn’t establish that a modification is allowed.</p>
        <p>Check the rules where you register and operate the vehicle. Send us the part numbers and manufacturer documentation so we can review the combination.</p>
        <a className="text-link" href="https://www.epa.gov/enforcement/epa-fact-sheet-re-aftermarket-defeat-devices-and-tampering" target="_blank" rel="noopener">EPA guidance on tampering <span aria-hidden="true">↗</span></a>
      </aside>
    </div>
  </TuningGuide>;
}

export function NotFound() {
  return <>
    <Intro label="404 / EFItrix" title="Page not found">Check the address or use one of the links below.</Intro>
    <div className="shell page-body page-links"><Action primary href="/">Return home</Action><Action href="/services">Services</Action><Action href="/contact">Contact us</Action></div>
  </>;
}

const prepKey = 'efitrix.prep.v1';
function loadPrep() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(prepKey));
    if (saved && Number.isInteger(saved.session) && sessions[saved.session] && Array.isArray(saved.checked)) return saved;
  } catch { /* Storage can be disabled. The checklist still works in memory. */ }
  return { session: 0, checked: [] };
}

export function Prep() {
  const [setup, setSetup] = useState(loadPrep);
  const [saved, setSaved] = useState(() => setup.checked.length > 0);
  const { session, checked } = setup;
  const groups = prepGroups(setup);
  const tasks = groups.flatMap(group => group.items);
  const count = tasks.filter(([key]) => checked.includes(key)).length;
  const total = tasks.length;
  function update(change) {
    const next = { ...setup, ...change };
    setSetup(next);
    try {
      sessionStorage.setItem(prepKey, JSON.stringify(next));
      setSaved(true);
    } catch { setSaved(false); }
  }
  return <TuningGuide page="prep">
    <div className="guide-columns prep-layout">
      <section>
        <div className="prep-setup">
          <h2>Choose your session</h2>
          <GuidePicker choices={sessions} value={session} onChange={i => update({session: i})} label="Session type" />
          <fieldset>
            <legend>Add checks for your setup</legend>
            {Object.entries(options).map(([key, label]) =>
              <label key={key}><input type="checkbox" checked={!!setup[key]} onChange={e => update({[key]: e.target.checked})} />{label}</label>)}
          </fieldset>
        </div>
        <div className="prep-print">EFItrix / Tuning prep checklist<br />{sessions[session]}{Object.entries(options).filter(([key]) => setup[key]).map(([key,label]) => ' / ' + label)}</div>
        {groups.map(({title, items}, i) => <section key={title} className="prep-group">
          <h3><span>0{i+1}</span>{title}</h3>
          {items.map(([key, line]) => <label key={key}>
            <input type="checkbox" checked={checked.includes(key)}
              onChange={e => update({checked: e.target.checked ? [...checked, key] : checked.filter(item => item !== key)})} />
            <span>{line}</span>
          </label>)}
          {i === 2 && <Action href="/?fuel=quote#race-fuels">Check race fuel availability</Action>}
          {i === 3 && session !== 2 && <Action href="/dyno#waiver">Get the dyno waiver</Action>}
        </section>)}
      </section>
      <aside className="guide-note prep-progress">
        <p className="work-label">Your checklist</p>
        <h3 role="status">{count} of {total} checked</h3>
        <progress max={total} value={count} aria-label="Checklist progress" />
        <p>{count === total ? 'Checklist complete. ' : ''}This list is for your own records. Submit your build sheet separately through your appointment link.</p>
        <button type="button" className="button primary" onClick={() => window.print()}>Print checklist
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" fill="none" aria-hidden="true"><path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h2"/></svg>
        </button>
        <div className="prep-state"><small>{saved ? 'Saved in this tab' : 'This visit only'}</small>
          <button type="button" disabled={!checked.length} onClick={() => update({checked: []})}>Clear checks</button>
        </div>
      </aside>
    </div>
    <Next title="Ready to schedule?"><Action primary href={requestLink(session)}>Request a tune</Action><Action href="/equipment">Shop equipment</Action></Next>
  </TuningGuide>;
}
