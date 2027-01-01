import React, { useRef, useState } from 'react';
import PolicyCheck from './PolicyCheck.jsx';
import { durationFor, needsDynoWaiver, sessionLength } from './shop-hours.mjs';
import { TUNE_FORM_NAME } from './tune-form.mjs';
import { emailLink, inbox, tuningOptions, requestLink } from './site.mjs';
import BookingPreview from './BookingPreview.jsx';
import {remotePolicy} from './booking-preview.mjs';
import {inTrial} from './visit.mjs';
import './request-tune.css';

const options = [
  { id:0, title:tuningOptions[0], location:'AT EFITRIX', text:'We connect the dyno directly to the driven hubs, so tire grip won’t limit the pull.' },
  { id:1, title:tuningOptions[1], location:'AT EFITRIX', text:'For all-wheel-drive cars. We’ll check your drivetrain and tire sizes for the Mustang MD500.' },
  { id:2, title:tuningOptions[2], location:'YOUR GARAGE', text:'Work with us from your location. You’ll need access to the ECU and a way to record and share data logs.' },
  { id:2, dyno:true, title:'Remote dyno tuning', location:'YOUR LOCAL DYNO', text:'Your local operator runs the dyno while we tune remotely. Have the shop name, time zone and logging software handy.' },
];
function bookingUrl(id,dyno=false){
  const url=requestLink(id);
  return url.replace('#',(dyno?'&appointment=1':'')+(inTrial?'&trial=1':'')+'#');
}


const standardSteps = ['Vehicle & contact', 'Engine & fuel', 'Power adders', 'Readiness checks'];

function Field({ label, name, required = true, wide = false, hint, choices, rows, ...props }) {
  const common = { name, id: 'tune-' + name, required, 'aria-describedby': hint ? 'hint-' + name : undefined, ...props };
  return <label className={'tune-field' + (wide ? ' tune-wide' : '')} htmlFor={common.id}>
    <span>{label}{!required && ' (optional)'}</span>
    {choices ? <select {...common}>
      {props.defaultValue === undefined && <option value="">Select one</option>}
      {choices.map(item=><option key={item}>{item}</option>)}
    </select> : rows ? <textarea maxLength={4000} rows={rows} {...common}/> :
      <input maxLength={200} {...common}/>}
    {hint && <small id={'hint-' + name}>{hint}</small>}
  </label>;
}

function Check({ name, children, optional = false, ...props }) {
  return <label className="build-check tune-wide">
    <input type="checkbox" name={name} value="Yes" required={!optional} {...props}/><span>{children}</span>
  </label>;
}

function Hardware({ id, label }) {
  const [oem, setOEM] = useState(false);
  return <>
    <Check name={id + '-oem'} optional checked={oem} onChange={event=>setOEM(event.target.checked)}>
      OEM {label} · original factory unit
    </Check>
    {!oem && <Field wide name={id + '-model'} label={'Aftermarket ' + label + ' make and model'}
      hint="List each unit if you have more than one." />}
  </>;
}

export function BuildSheet({ newRequest=false, demo=false, manual=false, bill=false, service, customer, timeframe, send, pause, readinessFor }) {
  const startup = customer.baseFile && !readinessFor;
  const first = readinessFor ? 3 : startup ? 1 : 0;
  const steps = startup ? ['Engine & fuel','Power adders','Base or OE file'] : standardSteps.slice(first);
  const [step, setStep] = useState(first);
  const [contact, setContact] = useState('Email');
  const [build, setBuild] = useState('');
  const [ecu, setECU] = useState(customer['ecu-type'] || '');
  const [inj, setInj] = useState('');
  const [induction, setInduction] = useState(readinessFor?.induction || '');
  const [nitrous, setNitrous] = useState('');
  const [pressure, setPressure] = useState(readinessFor?.['pressure-type'] || '');
  const title = useRef(null);
  const turbo = ['Turbocharged', 'Twin-charged'].includes(induction);
  const blower = ['Supercharged', 'Centrifugal supercharger', 'Twin-charged'].includes(induction);
  const remote = service === tuningOptions[2] || service === 'Remote dyno tuning';
  const last = step === 3;
  const jump = (index, target) => {
    setStep(index);
    requestAnimationFrame(() => {
      const focus = target || title.current;
      focus?.focus({preventScroll:true});
      focus?.scrollIntoView({block:target ? 'center' : 'start', behavior:'instant'});
      if (target?.reportValidity) target.reportValidity();
    });
  };

  function advance(event) {
    event.preventDefault();
    if (!service) return;
    const form = event.currentTarget;
    // Validate earlier panels again before sending and reveal any field needing attention.
    for (let i = first; i <= step; i++) {
      for (const field of form.querySelector('[data-step="' + i + '"]').elements) {
        if (!field.willValidate) continue;
        if (field.required && ['text','textarea'].includes(field.type)) {
          field.setCustomValidity(field.value && !field.value.trim() ? 'Please enter more than spaces.' : '');
        }
        if (!field.validity.valid) { jump(i, field); return; }
      }
    }
    if (!last) { jump(step + 1); return; }
    const data = new FormData(form);
    const version=data.get('policyVersion');
    data.delete('policyVersion');
    send(data,version);
  }

  return <form method="post" onSubmit={advance} noValidate>
    <input type="hidden" name="form-name" value={TUNE_FORM_NAME} />
    <input type="hidden" name="subject" value={'EFItrix build sheet - ' + service} />
    <input type="hidden" name="source" value="Appointment preview" />
    <input type="hidden" name="timeframe" value={timeframe} />
    <input type="hidden" name="service" value={service} />
    <p hidden><label>Leave this field empty<input name="bot-field" tabIndex="-1" autoComplete="off" /></label></p>
    <div className="build-progress" hidden={!!readinessFor} ref={title} tabIndex="-1">
      <ol aria-label="Build sheet steps" style={{gridTemplateColumns:'repeat('+steps.length+', minmax(0,1fr))'}}>{steps.map((label,i)=><li key={label} aria-current={step===i+first ? 'step' : undefined}>
        <span>{i+first<step ? '✓' : '0'+(i+1)}</span> {label}
      </li>)}</ol>
      <p role="status">Step {step-first+1} of {steps.length} · {steps[step-first]}</p>
    </div>
    <div className="tune-details-layout">
      <div className="tune-form-panel">
        {customer['shop-name'] && <div className="bp-carry">
          <strong>{customer['shop-name']}</strong>
          {customer['po-number'] && <span>PO number · {customer['po-number']}</span>}
        </div>}
        <p className="tune-required-note">All fields are required unless marked optional.</p>
        {!customer.baseFile && <fieldset data-step="0" hidden={step!==0}>
          <legend>Vehicle &amp; contact</legend>
          <p className="tune-helper">We filled in your vehicle, name and email. {newRequest||manual?'Use Edit appointment details to make corrections.':<>If anything is incorrect, <a href="/contact" className="inline-action" target="_blank" rel="noreferrer">contact the shop</a> before submitting.</>}</p>
          <div className="tune-fields">
            <Field label="Vehicle year" name="year" defaultValue={customer['year']} readOnly={!!customer.year} type="number" min="1900" max={new Date().getFullYear()+2} inputMode="numeric" />
            <Field label="Make" name="make" defaultValue={customer['make']} readOnly={!!customer.make} placeholder="Chevrolet" />
            <Field label="Model & trim" name="model" defaultValue={customer['model']} readOnly={!!customer.model} placeholder="Corvette Z06" />
            <Field label="Transmission & drivetrain" name="transmission" placeholder="6-speed manual, RWD" />
            <Field label="Your name" name="name" defaultValue={customer['name']} readOnly={!!customer.name} autoComplete="name" maxLength={120} />
            <Field label="Email address" name="email" defaultValue={customer['email']} readOnly={!!customer.email} type="email" autoComplete="email" maxLength={254} />
            <Field label="Preferred contact" name="contact-preference" choices={['Email','Phone']} value={contact} onChange={e=>setContact(e.target.value)}/>
            <Field label="Phone number" name="phone" defaultValue={customer['phone']} type="tel" pattern="(?=(?:[^0-9]*[0-9]){7,}).*" title="Include your area code." required={contact==='Phone'} autoComplete="tel" maxLength={40} />
            <Field label="City / state or country" name="location" wide autoComplete="address-level2" required={false} />
            {service==='Remote dyno tuning' && <Field label="Dyno location, time zone, operator and logging software" name="remote-dyno" defaultValue={customer['remote-dyno']} rows={2} wide />}
          </div>
        </fieldset>}
        {!readinessFor && <><fieldset data-step="1" hidden={step!==1}>
          <legend>Engine &amp; fuel</legend>
          <div className="tune-fields">
            {startup && <Field label="Transmission & drivetrain" name="transmission" wide placeholder="6-speed manual, RWD" />}
            <Field label="Engine & displacement" name="engine" placeholder="LT1 6.2 L"/>
            <Field label="Engine configuration" name="engine-build" choices={['Stock long block','Built / modified engine']} value={build} onChange={e=>setBuild(e.target.value)}/>
            {build.startsWith('Built') && <>
              <Field label="Static compression ratio" name="compression" placeholder="Ratio, e.g. 10.5:1" wide />
              <Field label="Engine build details" name="engine-internals" rows={3} wide hint="Include rotating assembly, pistons, heads, cam specs and valvetrain changes."/>
            </>}
            {!startup && <><Field label="ECU type" name="ecu-type" choices={['Stock / OEM','Standalone']} value={ecu} onChange={e=>setECU(e.target.value)} />
            <Field label="ECU model or tuning platform" name="ecu" defaultValue={customer.ecu} required={customer.baseFile || ecu==='Standalone'} placeholder="E92, MoTeC M150, Holley…"/></>}
            <Field label="Fuel injectors" name="injectors" choices={['Stock / OEM','Aftermarket','Mixed / supplemental']} value={inj} onChange={e=>setInj(e.target.value)} />
            <Field label="Fuel type & grade" name="fuel" placeholder="93 pump, E85, race fuel…"/>
            {inj && inj!=='Stock / OEM' && <Field label="Injector brand, part number & flow rating" name="injector-details" wide hint="Include units and details for both sets if you run supplemental injection." />}
            <Field label="Fuel system" name="fuel-system" rows={2} wide hint="Enter stock or list pumps, regulator, lines and other changes."/>
            <Field label="Fuel pressure control" name="pressure-type" choices={['Fixed / regulated','Variable / ECU controlled']} value={pressure} onChange={e=>setPressure(e.target.value)}/>
            {startup ? <p className="tune-helper tune-wide">Include your intended pressure setting in the fuel system notes if you know it. We’ll ask for a verified reading after you receive the startup file.</p> : <Field label={pressure.startsWith('Variable') ? 'Verified supply pressure (psi)' : 'Base fuel pressure (psi)'} name="pressure-psi" type="number" min="0.01" step="any" inputMode="decimal"
              hint={pressure.startsWith('Variable') ? 'Note the operating conditions and pressure range in Fuel system.' : 'Enter your verified base setting.'}/>}
          </div>
        </fieldset>
        <fieldset data-step="2" hidden={step!==2}>
          <legend>Power adders &amp; modifications</legend>
          <div className="tune-fields">
            <Field label="Induction" name="induction" wide choices={['Naturally aspirated','Turbocharged','Supercharged','Centrifugal supercharger','Twin-charged']} value={induction} onChange={e=>setInduction(e.target.value)} hint="Choose twin-charged for a turbo and a supercharger together."/>
            {turbo && <Hardware id="turbo" label="turbocharger" />}
            {induction==='Twin-charged' && <Field label="Supercharger type" name="supercharger-type" wide choices={['Positive displacement','Centrifugal','Other']} />}
            {blower && <Hardware id="supercharger" label="supercharger" />}
            <Field label="Nitrous installed?" name="nitrous" wide choices={['No','Yes']} value={nitrous} onChange={e=>setNitrous(e.target.value)} />
            {nitrous==='Yes' && <Field label="Nitrous system, shot size & stages" name="nitrous-details" wide />}
            {startup ? <div className="bp-carry tune-wide"><strong>From your request · {customer['power-estimate']} hp</strong><span>{customer.modifications}</span></div> : <Field label="Estimated horsepower" name="power-estimate" defaultValue={customer['power-estimate']} type="number" min="1" step="any" inputMode="decimal" />}
            <Field label="Power measured at" name="power-basis" choices={['Wheels (whp)','Crankshaft (hp)']} />
            {!startup && <Field label="Other modifications" name="modifications" defaultValue={customer['modifications']} rows={3} wide hint="Include intake, exhaust, boost, cam, sensors and any other changes. Enter “stock” or “none” if applicable." />}
            <Field label="Goals & intended use" name="goals" rows={3} wide hint={service===tuningOptions[1] ? 'Include front and rear tire sizes for the MD500.' : remote ? 'Include your logging software and how you use the vehicle.' : 'How do you use the vehicle and what would you like to change?'} />
            <Field label={startup ? 'Additional modifications, symptoms or codes' : 'Symptoms, codes or other notes'} name="current-issues" rows={2} wide required={false} />
          </div>
        </fieldset></>}
        {startup ? <fieldset data-step="3" hidden={!last}>
          <legend>Send your base or OE file</legend>
          <p>We need the current base calibration or original factory (OE) file for your <strong>{customer.ecu}</strong> to prepare your startup file.</p>
          <div className="tune-fields">
            <Field wide label="How will you provide your file?" name="source-file" choices={[
              'Upload after submitting this request','Email it separately'
            ]} hint="This records your preference only. In Preview #1, use a sample upload after saving your request. Please don’t email a real file."/>
          </div>
          <p className="tune-helper">Once you receive the startup file, return to your appointment to finish the vehicle checks.</p>
          {newRequest&&!manual&&<PolicyCheck/>}
        </fieldset> : <fieldset data-step="3" hidden={!last}>
          <legend>Vehicle readiness</legend>
          <p className="tune-helper">Confirm only what you’ve verified. If something needs attention, <a className="inline-action" href="/contact" target="_blank" rel="noopener">contact EFItrix</a> before your session.</p>
          <div className="tune-fields">
            {readinessFor && <Field wide label={pressure.startsWith('Variable') ? 'Verified supply pressure (psi)' : 'Base fuel pressure (psi)'} name="pressure-psi" type="number" min="0.01" step="any" inputMode="decimal"/>}
            {readinessFor && pressure.startsWith('Variable') && <Field wide label="Operating conditions and pressure range" name="pressure-conditions" />}
            <Field label="Spark plug brand & part number" name="plug-number" wide />
            <Field label="Measured plug gap" name="plug-gap" type="number" min="0.0001" step="any" inputMode="decimal" />
            <Field label="Gap units" name="gap-unit" choices={['Inches','Millimeters']} defaultValue="Inches" />
            <Check name="engine-healthy">I’ve checked the engine and confirmed it’s mechanically healthy.</Check>
            <Check name="leak-free">I’ve checked for oil, coolant and fuel leaks and found none.</Check>
            <Check name="fresh-plugs">Fresh spark plugs are installed. I verified the part number and gap above.</Check>
            {(turbo || blower) && <Check name="boost-leak-free">I’ve checked the charge system and confirmed there are no boost leaks.</Check>}
            <Check name="oe-sensors">I’ve verified the OE sensors are genuine, with no counterfeit replacements.</Check>
            <Check name="pressure-verified">I’ve checked fuel pressure and confirmed the {pressure.startsWith('Variable') ? 'supply reading' : 'base setting'} entered {readinessFor ? 'above' : 'on the engine step'}.</Check>
          </div>
          {newRequest&&!manual&&<PolicyCheck/>}
        </fieldset>}
        <div className="tune-send">
          <p>Use fictional details only. {demo?'This example only changes on this page.':'Signed-in tests save on submission.'} Leaving or refreshing this page clears unfinished work.</p>
          <button type="button" className="tune-text-button" onClick={pause}>{startup||newRequest||manual ? 'Edit appointment details' : 'Return to appointment'}</button>
          <div className="build-actions">
            {step>first && <button type="button" className="tune-text-button" onClick={()=>jump(step-1)}>← Back</button>}
            <button type="submit" className="tune-submit">
              {last ? (startup||newRequest||manual ? (manual ? (bill?'Confirm & bill shop':'Approve & hold time') : 'Submit build & request time') : readinessFor ? 'Submit readiness checks' : 'Submit build sheet') : 'Next · ' + steps[step-first+1]} <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
      <aside className="tune-next">
        <p className="tune-kicker">BEFORE YOU SEND</p>
        <h2>Have these handy</h2>
        {startup ? <ol>
          <li><strong>{customer.year} {customer.make} {customer.model}</strong><span>{customer['ecu-type']} · {customer.ecu}</span></li>
          <li><strong>Build details</strong><span>Engine, injectors, fuel system, modifications and goals.</span></li>
          <li><strong>Current calibration</strong><span>Send your existing base or factory file. Readiness checks come later.</span></li>
        </ol> : readinessFor ? <ol>
          <li><strong>Spark plugs</strong><span>Part number and measured gap.</span></li>
          <li><strong>Fuel pressure</strong><span>Verified reading for your {pressure.toLowerCase()} system.</span></li>
        </ol> : <ol>
          <li><strong>Build sheet</strong><span>Engine specs, injector details, ECU, fuel type and an estimate of current horsepower.</span></li>
          <li><strong>Part numbers</strong><span>Aftermarket turbo or supercharger model, spark plug number and measured gap.</span></li>
          <li><strong>Verified fuel pressure</strong><span>Include the base setting or the measured supply pressure for an ECU-controlled system.</span></li>
        </ol>}
        <a href="/tuning-prep" target="_blank" rel="noopener">Prep checklist (new tab) <span aria-hidden="true">↗</span></a>
        {needsDynoWaiver(service) && <a href="/dyno" target="_blank" rel="noopener">Dyno waiver (new tab) <span aria-hidden="true">↗</span></a>}
      </aside>
    </div>
  </form>;
}

function readService() {
  const selected = new URLSearchParams(location.search).get('service');
  return tuningOptions.includes(selected) || selected==='Build drop-off' ? selected : '';
}

export default function RequestTune() {
  const service = readService();
  const params=new URLSearchParams(location.search);
  const visit = params.get('portal')||params.get('visit');
  const demo = !visit && params.get('demo')==='portal';
  const dyno = new URLSearchParams(location.search).get('appointment') === '1';
  return <div className="tune-page">
    <section className="tune-shell build-head" id="tune-details">
      {demo || service || visit ? <BookingPreview demo={demo} visit={visit} service={service||''} dyno={dyno} BuildSheet={BuildSheet}/> : <>
        <p className="tune-kicker">EFItrix / Tuning inquiries</p>
        <h1>Request <span>a tune.</span></h1>
        {inTrial&&<p className="bp-note">One-use booking test · Submit one fictional request with an address like alex@example.com. The shop reviews it in Preview #1. No email will be sent.</p>}
        <p className="tune-lede">Choose where you’ll tune and request a time. Unsure which session fits your car? <a className="inline-action" href={bookingUrl(3)}>Request a 15-minute consultation →</a></p>
        <dl className="tune-rates" aria-label="Tuning deposits after approval">
          <div><dt>Standard tuning</dt><dd>$100 deposit</dd></div>
          <div><dt>Tuning with a startup base file</dt><dd>$250 total deposit</dd></div>
          <div><dt>Verified shops &amp; consultations</dt><dd>No tuning deposit</dd></div>
        </dl>
        <p className="tune-terms">If a deposit is due, pay or use a waiver code within 24 hours of approval or before tuning, whichever comes first. We credit your deposit toward the final invoice.</p>
        <div className="tune-options" id="tune-choices">{options.map(option=>
          <a className="tune-option" key={option.title} href={bookingUrl(option.id,option.dyno)}>
            <span className="tune-option-top">{option.location}<span>{sessionLength(durationFor(option.title))}</span></span>
            <strong>{option.title}</strong><span className="tune-option-copy">{option.text}</span>
            <span className="tune-option-bottom">Schedule now <span aria-hidden="true">→</span></span>
          </a>
        )}</div>
        {inTrial&&<div className="policy-inline">
          <a href={bookingUrl(3,true)}>In-shop dyno selection →</a>
          <a href="/request-tune?trial=1&service=Build%20drop-off#tune-details">Build drop-off →</a>
        </div>}
        <p className="tune-terms"><strong>Remote tuning</strong> · {remotePolicy}</p>
        <p className="tune-terms">Request a time at least <strong>24 hours ahead</strong>. Build sheets are due <strong>48 hours before tuning</strong>. Booking within 48 hours or requesting a startup file? Submit the sheet with your request. For startup files, finish the vehicle checks after startup.</p>
        <div className="policy-inline"><a href="/shop-policies#deposits" target="_blank" rel="noreferrer">Deposits &amp; cancellations ↗</a><a href="/privacy" target="_blank" rel="noreferrer">Privacy policy ↗</a></div>
        <p className="bp-note">Preview only · Use fictional details. Signed-in tests use the private shop calendar. No charges or customer emails.</p>
      </>}
    </section>
    <section className="tune-contact tune-shell"><div><p className="tune-kicker">QUESTIONS ABOUT YOUR SETUP?</p><h2>Talk to EFItrix</h2></div><div><a href="/faq">Browse the shop FAQ →</a><a href={emailLink('Build sheet question','tuning')}>{inbox.tuning} ↗</a><a href="tel:+14846331483">484-633-1483</a><p>Germansville, Pennsylvania</p></div></section>
  </div>;
}
