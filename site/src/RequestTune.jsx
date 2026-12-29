import React, { useEffect, useRef, useState } from 'react';
import { submitTuneRequest, TUNE_FORM_NAME } from './tune-form.mjs';
import { emailLink, inbox, tuningOptions, requestLink } from './site.mjs';
import { Preference } from './Preference.jsx';
import { shopDate } from './scheduling.mjs';
import './request-tune.css';

const options = [
  { value: tuningOptions[0], number: '01', title: tuningOptions[0], detail: 'IN-SHOP / HUB DYNO', text: 'For high-power cars or traction issues. The dyno connects directly to the driven hubs.' },
  { value: tuningOptions[1], number: '02', title: tuningOptions[1], detail: 'IN-SHOP / MUSTANG MD500', text: 'For all-wheel-drive cars. We’ll check your drivetrain and tire sizes for the Mustang MD500.' },
  { value: tuningOptions[2], number: '03', title: tuningOptions[2], detail: 'YOUR VEHICLE / YOUR LOCATION', text: 'Work with us from your location. We’ll check your ECU and logging software first.' },
  { value: tuningOptions[3], number: '04', title: tuningOptions[3], detail: 'START WITH A CONVERSATION', text: 'Tell us what you drive and what you’d like to change. We’ll recommend a tuning option.' },
];


const steps = ['Vehicle & contact', 'Engine & fuel', 'Power adders', 'Readiness checks'];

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

function BuildSheet({ service, contact, setContact, status, appointment, send }) {
  const [step, setStep] = useState(0);
  const [date, setDate] = useState('');
  const [dateError, setDateError] = useState(false);
  const [build, setBuild] = useState('');
  const [ecu, setECU] = useState('');
  const [inj, setInj] = useState('');
  const [induction, setInduction] = useState('');
  const [nitrous, setNitrous] = useState('');
  const [pressure, setPressure] = useState('');
  const title = useRef(null);
  const calendar = useRef(null);
  const sending = status === 'sending';
  const turbo = ['Turbocharged', 'Twin-charged'].includes(induction);
  const blower = ['Supercharged', 'Centrifugal supercharger', 'Twin-charged'].includes(induction);
  const remote = service === tuningOptions[2];
  const last = step === steps.length - 1;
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
    if (!service || sending) return;
    const form = event.currentTarget;
    if (appointment && (!date || date < shopDate())) {
      setDateError(true); jump(0, calendar.current); return;
    }
    // Validate earlier panels again before sending and reveal any field needing attention.
    for (let i = 0; i <= step; i++) {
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
    if (appointment) data.set('timeframe', 'Requested: ' + date + ' · ' + (data.get('time') || 'Flexible') + ' ET');
    send(data);
  }

  return <form name={TUNE_FORM_NAME} method="POST" action="/__forms.html" data-netlify="true" netlify-honeypot="bot-field"
    onSubmit={advance} noValidate aria-busy={sending}>
    <input type="hidden" name="form-name" value={TUNE_FORM_NAME} />
    <input type="hidden" name="subject" value={'EFItrix ' + (appointment ? 'dyno appointment' : 'tuning inquiry') + ' - ' + service} />
    <input type="hidden" name="source" value={appointment ? 'Scheduling / build sheet' : 'Request a Tune website preview'} />
    <input type="hidden" name="service" value={service} />
    <p hidden><label>Leave this field empty<input name="bot-field" tabIndex="-1" autoComplete="off" /></label></p>
    <div className="build-progress" ref={title} tabIndex="-1">
      <ol aria-label="Build sheet steps">{steps.map((label,i)=><li key={label} aria-current={step===i ? 'step' : undefined}>
        <span>{i<step ? '✓' : '0'+(i+1)}</span> {label}
      </li>)}</ol>
      <p role="status">Step {step+1} of 4 · {steps[step]}</p>
    </div>
    <div className="tune-details-layout">
      <div className="tune-form-panel">
        <p className="tune-required-note">All fields are required unless marked optional.</p>
        <fieldset disabled={sending} data-step="0" hidden={step!==0}>
          <legend>Vehicle &amp; contact</legend>
          {appointment && <div className="visit-panel build-calendar" tabIndex="-1" ref={calendar}>
            <p>Request a date in Eastern time. We’ll confirm availability after reviewing your build.</p>
            <Preference date={date} select={day=>{setDate(day); setDateError(false)}} error={dateError}/>
          </div>}
          <div className="tune-fields">
            <Field label="Vehicle year" name="year" type="number" min="1900" max={new Date().getFullYear()+2} inputMode="numeric" />
            <Field label="Make" name="make" placeholder="Chevrolet" />
            <Field label="Model & trim" name="model" placeholder="Corvette Z06" />
            <Field label="Transmission & drivetrain" name="transmission" placeholder="6-speed manual, RWD" />
            <Field label="Your name" name="name" autoComplete="name" maxLength={120} />
            <Field label="Email address" name="email" type="email" autoComplete="email" maxLength={254} />
            <Field label="Preferred contact" name="contact-preference" choices={['Email','Phone']} value={contact} onChange={e=>setContact(e.target.value)}/>
            <Field label="Phone number" name="phone" type="tel" pattern="(?=(?:[^0-9]*[0-9]){7,}).*" title="Include your area code." required={contact==='Phone'} autoComplete="tel" maxLength={40} />
            <Field label="City / state or country" name="location" wide autoComplete="address-level2" required={false} />
            {appointment && remote && <Field label="Dyno location, time zone, operator and logging software" name="remote-dyno" rows={2} wide />}
            {!appointment && <Field label="Preferred timeframe" name="timeframe" wide required={false} />}
          </div>
        </fieldset>
        <fieldset disabled={sending} data-step="1" hidden={step!==1}>
          <legend>Engine &amp; fuel</legend>
          <div className="tune-fields">
            <Field label="Engine & displacement" name="engine" placeholder="LT1 6.2 L"/>
            <Field label="Engine configuration" name="engine-build" choices={['Stock long block','Built / modified engine']} value={build} onChange={e=>setBuild(e.target.value)}/>
            {build.startsWith('Built') && <>
              <Field label="Static compression ratio" name="compression" placeholder="Ratio, e.g. 10.5:1" wide />
              <Field label="Engine build details" name="engine-internals" rows={3} wide hint="Include rotating assembly, pistons, heads, cam specs and valvetrain changes."/>
            </>}
            <Field label="ECU type" name="ecu-type" choices={['Stock / OEM','Standalone']} value={ecu} onChange={e=>setECU(e.target.value)} />
            <Field label="ECU model or tuning platform" name="ecu" required={ecu==='Standalone'} placeholder="E92, MoTeC M150, Holley…"/>
            <Field label="Fuel injectors" name="injectors" choices={['Stock / OEM','Aftermarket','Mixed / supplemental']} value={inj} onChange={e=>setInj(e.target.value)} />
            <Field label="Fuel type & grade" name="fuel" placeholder="93 pump, E85, race fuel…"/>
            {inj && inj!=='Stock / OEM' && <Field label="Injector brand, part number & flow rating" name="injector-details" wide hint="Include units and details for both sets if you run supplemental injection." />}
            <Field label="Fuel system" name="fuel-system" rows={2} wide hint="Enter stock or list pumps, regulator, lines and other changes."/>
            <Field label="Fuel pressure control" name="pressure-type" choices={['Fixed / regulated','Variable / ECU controlled']} value={pressure} onChange={e=>setPressure(e.target.value)}/>
            <Field label={pressure.startsWith('Variable') ? 'Verified supply pressure (psi)' : 'Base fuel pressure (psi)'} name="pressure-psi" type="number" min="0.01" step="any" inputMode="decimal"
              hint={pressure.startsWith('Variable') ? 'Note the operating conditions and pressure range in Fuel system.' : 'Enter your verified base setting.'}/>
          </div>
        </fieldset>
        <fieldset disabled={sending} data-step="2" hidden={step!==2}>
          <legend>Power adders &amp; modifications</legend>
          <div className="tune-fields">
            <Field label="Induction" name="induction" wide choices={['Naturally aspirated','Turbocharged','Supercharged','Centrifugal supercharger','Twin-charged']} value={induction} onChange={e=>setInduction(e.target.value)} hint="Choose twin-charged for a turbo and a supercharger together."/>
            {turbo && <Hardware id="turbo" label="turbocharger" />}
            {induction==='Twin-charged' && <Field label="Supercharger type" name="supercharger-type" wide choices={['Positive displacement','Centrifugal','Other']} />}
            {blower && <Hardware id="supercharger" label="supercharger" />}
            <Field label="Nitrous installed?" name="nitrous" wide choices={['No','Yes']} value={nitrous} onChange={e=>setNitrous(e.target.value)} />
            {nitrous==='Yes' && <Field label="Nitrous system, shot size & stages" name="nitrous-details" wide />}
            <Field label="Estimated horsepower" name="power-estimate" type="number" min="1" step="any" inputMode="decimal" />
            <Field label="Power measured at" name="power-basis" choices={['Wheels (whp)','Crankshaft (hp)']} />
            <Field label="Other modifications" name="modifications" rows={3} wide hint="Include intake, exhaust, boost, cam, sensors and any other changes. Enter “stock” or “none” if applicable." />
            <Field label="Goals & intended use" name="goals" rows={3} wide hint={service===tuningOptions[1] ? 'Include front and rear tire sizes for the MD500.' : remote ? 'Include your logging software and how you use the vehicle.' : 'How do you use the vehicle and what would you like to change?'} />
            <Field label="Symptoms, codes or other notes" name="current-issues" rows={2} wide required={false} />
          </div>
        </fieldset>
        <fieldset disabled={sending} data-step="3" hidden={!last}>
          <legend>Vehicle readiness</legend>
          <p className="tune-helper">Confirm only what you’ve verified. If something needs attention, <a className="inline-action" href="/contact" target="_blank" rel="noopener">contact EFItrix</a> before requesting a tune.</p>
          <div className="tune-fields">
            <Field label="Spark plug brand & part number" name="plug-number" wide />
            <Field label="Measured plug gap" name="plug-gap" type="number" min="0.0001" step="any" inputMode="decimal" />
            <Field label="Gap units" name="gap-unit" choices={['Inches','Millimeters']} defaultValue="Inches" />
            <Check name="engine-healthy">I’ve checked the engine and confirmed it’s mechanically healthy.</Check>
            <Check name="leak-free">I’ve checked for oil, coolant and fuel leaks and found none.</Check>
            <Check name="fresh-plugs">Fresh spark plugs are installed. I verified the part number and gap above.</Check>
            {(turbo || blower) && <Check name="boost-leak-free">I’ve checked the charge system and confirmed there are no boost leaks.</Check>}
            <Check name="oe-sensors">I’ve verified the OE sensors are genuine, with no counterfeit replacements.</Check>
            <Check name="pressure-verified">I’ve checked fuel pressure and confirmed the {pressure.startsWith('Variable') ? 'supply reading' : 'base setting'} entered on the engine step.</Check>
          </div>
        </fieldset>
        {status === 'error' && <div className="tune-error" role="alert"><strong>We couldn’t confirm receipt.</strong> Your entries are still here. Check with us at <a href={emailLink('Tuning request','tuning')}>{inbox.tuning}</a> before trying again.</div>}
        <div className="tune-send">
          {last && <p>We’ll review your build before confirming a time. Sending a request doesn’t book a session.</p>}
          <div className="build-actions">
            {step>0 && <button type="button" className="tune-text-button" disabled={sending} onClick={()=>jump(step-1)}>← Back</button>}
            <button type="submit" className="tune-submit" disabled={sending}>
              {sending ? 'Sending…' : last ? 'Send tuning request' : 'Next · ' + steps[step+1]} <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
      <aside className="tune-next">
        <p className="tune-kicker">BEFORE YOU SEND</p>
        <h2>Have these handy</h2>
        <ol>
          <li><strong>Build sheet</strong><span>Engine specs, injector details, ECU, fuel type and an estimate of current horsepower.</span></li>
          <li><strong>Part numbers</strong><span>Aftermarket turbo or supercharger model, spark plug number and measured gap.</span></li>
          <li><strong>Verified fuel pressure</strong><span>Include the base setting or the measured supply pressure for an ECU-controlled system.</span></li>
        </ol>
        <a href="/tuning-prep" target="_blank" rel="noopener">Prep checklist (new tab) <span aria-hidden="true">↗</span></a>
        {service===tuningOptions[0] && <a href="/dyno" target="_blank" rel="noopener">Hub dyno waiver (new tab) <span aria-hidden="true">↗</span></a>}
      </aside>
    </div>
  </form>;
}

function readService() {
  const selected = new URLSearchParams(location.search).get('service');
  return tuningOptions.includes(selected) ? selected : '';
}

export default function RequestTune() {
  const [service, setService] = useState(readService);
  const appointment = new URLSearchParams(location.search).get('appointment') === '1';
  const [contact, setContact] = useState('Email');
  const [status, setStatus] = useState('idle');
  const pending = useRef(false);
  const top = useRef(null);
  const focusTop = () => requestAnimationFrame(()=>{
    top.current?.focus({preventScroll:true});
    top.current?.scrollIntoView({block:'start',behavior:'instant'});
  });
  useEffect(()=>{
    const restore = () => { setService(readService()); focusTop(); };
    addEventListener('popstate', restore);
    return ()=>removeEventListener('popstate', restore);
  },[]);
  function navigate(url) {
    if (pending.current) return;
    history.pushState(null, '', url);
    setService(readService());
    setStatus('idle');
    focusTop();
  }
  async function send(data) {
    if (pending.current || status==='success') return;
    pending.current=true;
    setStatus('sending');
    try {
      await submitTuneRequest(data);
      setStatus('success'); setContact('Email'); focusTop();
    } catch { setStatus('error'); }
    finally { pending.current=false; }
  }
  return <div className="tune-page">
    <section className="tune-shell build-head" id="tune-details" ref={top} tabIndex="-1">
      {status==='success' ? <div className="tune-success" role="status">
        <span className="tune-success-mark" aria-hidden="true">✓</span>
        <h1>Request received</h1>
        <p>We’ll review your build and contact you about timing and pricing. Please wait for appointment confirmation.</p>
        <div className="tune-success-actions"><a className="tune-submit" href="/tuning-prep">View the tuning prep checklist →</a>
          <button className="tune-text-button" type="button" onClick={()=>navigate('/request-tune')}>Start another request</button></div>
      </div> : <>
        <div hidden={!!service}>
          <p className="tune-kicker">EFItrix / Tuning inquiries</p>
          <h1>Request <span>a tune.</span></h1>
          <p className="tune-lede">Choose a service to start your build sheet. We’ll need your vehicle details, modifications and readiness checks before we schedule a session.</p>
          <div className="tune-options" id="tune-choices">{options.map((option,i)=>{
            const href=appointment ? requestLink(i).replace('#','&appointment=1#') : requestLink(i);
            return <a className="tune-option" key={option.value} href={href} onClick={event=>{
              if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault(); navigate(href);
            }}>
              <span className="tune-option-top">{option.detail}</span>
              <strong>{option.title}</strong><span className="tune-option-copy">{option.text}</span>
              <span className="tune-option-bottom">Start build sheet <span aria-hidden="true">→</span></span>
            </a>;
          })}</div>
        </div>
        <div hidden={!service}>
          <p className="tune-kicker">EFItrix / {appointment ? 'Dyno appointment' : 'Tuning request'}</p>
          <div className="tune-recap"><h1>Build <span>sheet.</span></h1>
            <div><strong>{service}</strong>
              <button type="button" className="tune-text-button" disabled={pending.current} onClick={()=>navigate('/request-tune'+(appointment?'?appointment=1':''))}>Change service</button>
            </div>
          </div>
          <BuildSheet service={service} contact={contact} setContact={setContact} appointment={appointment} status={status} send={send} />
        </div>
      </>}
    </section>
    <section className="tune-contact tune-shell"><div><p className="tune-kicker">QUESTIONS ABOUT YOUR SETUP?</p><h2>Talk to EFItrix</h2></div><div><a href={emailLink('Build sheet question','tuning')}>{inbox.tuning} ↗</a><a href="tel:+14846331483">484-633-1483</a><p>Germansville, Pennsylvania</p></div></section>
  </div>;
}
