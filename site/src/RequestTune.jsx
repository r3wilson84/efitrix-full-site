import React, { useEffect, useRef, useState } from 'react';
import { submitTuneRequest, TUNE_FORM_NAME } from './tune-form.mjs';
import './request-tune.css';
import { emailLink, inbox, tuningOptions } from './site.mjs';

const options = [
  { value: tuningOptions[0], number: '01', title: tuningOptions[0], detail: 'IN-SHOP / HUB DYNO', text: 'Controlled testing under load to evaluate your combination and refine the calibration.' },
  { value: tuningOptions[1], number: '02', title: tuningOptions[1], detail: 'IN-SHOP / MUSTANG MD500', text: 'AWD chassis dyno tuning on our Mustang MD500. Share your setup so we can confirm suitability and scheduling.' },
  { value: tuningOptions[2], number: '03', title: tuningOptions[2], detail: 'YOUR VEHICLE / YOUR LOCATION', text: 'Calibration support through datalogs and revisions. We will confirm ECU, software, and logging requirements first.' },
  { value: tuningOptions[3], number: '04', title: tuningOptions[3], detail: 'START WITH A CONVERSATION', text: 'Not sure which approach fits? Tell us about your vehicle, how you use it, and what you want to improve.' },
];

function Field({ label, name, required = false, children, wide = false, hint, ...props }) {
  return <label className={`tune-field${wide ? ' tune-wide' : ''}`} htmlFor={`tune-${name}`}>
    <span>{label}{required && <span className="tune-required" aria-hidden="true"> *</span>}</span>
    {children || <input id={`tune-${name}`} name={name} required={required} aria-describedby={hint ? `hint-${name}` : undefined} {...props} />}
    {hint && <small id={`hint-${name}`}>{hint}</small>}
  </label>;
}

export default function RequestTune() {
  const initial = new URLSearchParams(window.location.search).get('service');
  const [service, setService] = useState(options.some(option => option.value === initial) ? initial : '');
  const [contact, setContact] = useState('Email');
  const [status, setStatus] = useState('idle');
  const [formKey, setFormKey] = useState(0);
  const detailsRef = useRef(null);
  const statusRef = useRef(null);
  const pending = useRef(false);
  useEffect(() => { if (status === 'success' || status === 'error') statusRef.current?.focus(); }, [status]);

  function chooseService(value) {
    setService(value);
    // Only the service belongs in the URL. Never put customer details there.
    const url = new URL(location.href);
    if (value) url.searchParams.set('service', value);
    else url.searchParams.delete('service');
    url.hash = '';
    history.replaceState(history.state, '', url);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current || status === 'success') return;
    const data = new FormData(event.currentTarget);
    pending.current = true;
    setStatus('sending');
    try {
      await submitTuneRequest(data);
      setStatus('success');
    } catch {
      setStatus('error');
    } finally {
      pending.current = false;
    }
  }

  return <div className="tune-page">
    <section className="tune-intro tune-shell" aria-labelledby="tune-title">
      <a className="tune-back" href="/">EFItrix <span aria-hidden="true">/</span> Tuning inquiries</a>
      <p className="tune-kicker">THE COMBINATION COMES FIRST</p>
      <h1 id="tune-title">Request <span>a tune.</span></h1>
      <p className="tune-lede">Tell us what you are building, how you use it, and where you want to take it. We will review your setup and discuss the right approach.</p>
      <div className="tune-intro-meta"><span>HUB DYNO</span><span>MUSTANG MD500 AWD</span><span>REMOTE CALIBRATION</span></div>
    </section>

    <section className="tune-workspace tune-shell" aria-label="Tuning request">
      {status === 'success' ? <div className="tune-success" role="status" ref={statusRef} tabIndex="-1">
        <span className="tune-success-mark" aria-hidden="true">✓</span>
        <p className="tune-kicker">REQUEST RECEIVED</p>
        <h2>Let’s talk about your setup.</h2>
        <p>We received your tuning request. We’ll review the details and follow up using your preferred contact method.</p>
        <p className="tune-muted">We’ll confirm vehicle suitability, pricing and availability with you before scheduling an appointment.</p>
        <div className="tune-success-actions"><a className="tune-submit" href="/tuning-prep">View the tuning prep checklist <span aria-hidden="true">→</span></a><button type="button" className="tune-text-button" onClick={() => { setStatus('idle'); chooseService(''); setContact('Email'); setFormKey(key => key + 1); }}>Start another request</button></div>
      </div> : <form key={formKey} name={TUNE_FORM_NAME} method="POST" action="/__forms.html" data-netlify="true" netlify-honeypot="bot-field" onSubmit={handleSubmit} onInput={event => {
          const field = event.target;
          if (field.required && ['text', 'textarea'].includes(field.type)) {
            field.setCustomValidity(field.value && !field.value.trim() ? 'Please enter more than spaces.' : '');
          }
        }} aria-busy={status === 'sending'}>
        <input type="hidden" name="form-name" value={TUNE_FORM_NAME} />
        <input type="hidden" name="subject" value={`EFItrix tuning inquiry - ${service || 'Service selection'}`} />
        <input type="hidden" name="source" value="Request a Tune website preview" />
        <p hidden><label>Leave this field empty<input name="bot-field" tabIndex="-1" autoComplete="off" /></label></p>
        <fieldset id="tune-choices" className="tune-service-picker" disabled={status === 'sending'}>
          <legend><span className="tune-step">01</span> Where should we start?</legend>
          <p className="tune-helper">{service ? <a className="inline-action" href="#tune-details">Continue to your vehicle details ↓</a> : 'Choose a service to open the form. We’ll confirm the details with you.'}</p>
          <div className="tune-options">{options.map(option => <label className={`tune-option${service === option.value ? ' selected' : ''}`} key={option.value}>
            <input type="radio" name="service" value={option.value} required checked={service === option.value} onChange={event => {
              chooseService(option.value);
              // Avoid moving keyboard users away from the radio group while arrowing.
              if (!event.target.matches(':focus-visible') && matchMedia('(max-width: 640px)').matches) {
                requestAnimationFrame(() => detailsRef.current?.scrollIntoView({ block: 'start' }));
              }
            }} aria-controls="tune-details" />
            <span className="tune-option-top"><span>{option.detail}</span><span aria-hidden="true" className="tune-choice-dot" /></span>
            <strong>{option.title}</strong><span className="tune-option-copy">{option.text}</span>
            <span className="tune-option-bottom">{service === option.value ? 'Selected' : 'Choose this option'}<span aria-hidden="true">{service === option.value ? '✓' : '↗'}</span></span>
          </label>)}</div>
        </fieldset>

        <div ref={detailsRef} id="tune-details" hidden={!service}>
          <div className="tune-recap">
            <div><span className="tune-kicker">Tuning request</span><h2>{service}{service === tuningOptions[1] && <small>Mustang MD500</small>}</h2></div>
            <a className="inline-action" href="#tune-choices">Change selection ↑</a>
          </div>
          <div className="tune-details-layout">
            <div className="tune-form-panel">
              <p className="tune-required-note">Fields marked <span aria-hidden="true">*</span> are required.</p>
              <fieldset disabled={!service || status === 'sending'}>
                <legend><span className="tune-step">02</span> You & your vehicle</legend>
                <div className="tune-fields">
                  <Field label="Your name" name="name" required autoComplete="name" maxLength="120" />
                  <Field label="Email address" name="email" type="email" required autoComplete="email" maxLength="254" />
                  <Field label="Phone number" name="phone" type="tel" pattern="(?=(?:[^0-9]*[0-9]){7,}).*" title="Enter a phone number including the area code." required={contact === 'Phone'} autoComplete="tel" maxLength="40" />
                  <Field label="Preferred contact" name="contact-preference"><select id="tune-contact-preference" name="contact-preference" value={contact} onChange={event => setContact(event.target.value)}><option>Email</option><option>Phone</option></select></Field>
                  <Field label="City / state or country" name="location" wide autoComplete="address-level2" maxLength="180" hint="Helpful for in-shop scheduling and remote support." />
                  <Field label="Vehicle year" name="year" required type="number" min="1900" max={new Date().getFullYear() + 2} inputMode="numeric" />
                  <Field label="Make" name="make" required maxLength="80" placeholder="e.g. Chevrolet" />
                  <Field label="Model" name="model" required maxLength="100" placeholder="e.g. Corvette" />
                  <Field label="Engine / displacement" name="engine" required maxLength="180" placeholder="e.g. LT1 6.2L" />
                  <Field label="Current fuel" name="fuel" required maxLength="160" placeholder="e.g. 93 pump, flex fuel, race E85" />
                  <Field label="ECU / tuning platform" name="ecu" maxLength="180" placeholder="Factory ECU, standalone, or not sure" />
                  <Field label="Goals & intended use" name="goals" required wide
                    hint={service === tuningOptions[1] ? 'Include your AWD system, transmission and front and rear tire sizes so we can check fitment.'
                      : service === tuningOptions[2] ? 'Tell us what you can use to record logs and when the issue occurs. We’ll arrange file sharing after we review the request.'
                      : service === tuningOptions[0] ? 'Include your drivetrain, tire size and any recent changes to the engine or fuel system.'
                      : 'Tell us what you want to improve and whether you can bring the car to Germansville.'}>
                    <textarea id="tune-goals" name="goals" aria-describedby="hint-goals" required rows="4" maxLength="6000" placeholder="How do you use the vehicle? What would you like to change?" />
                  </Field>
                </div>
                <details className="tune-extra"><summary>Add build details <span>Optional, but useful</span></summary><div className="tune-fields">
                  <Field label="Induction" name="induction"><select id="tune-induction" name="induction" defaultValue=""><option value="">Select if known</option><option>Naturally aspirated</option><option>Supercharged</option><option>Turbocharged</option><option>Nitrous</option><option>Other / not sure</option></select></Field>
                  <Field label="Transmission / drivetrain" name="transmission" maxLength="200" placeholder="e.g. manual, AWD" />
                  <Field label="Key modifications" name="modifications" wide><textarea id="tune-modifications" name="modifications" rows="3" maxLength="6000" placeholder="Camshaft, heads, compression, boost, injectors, fuel system, exhaust, etc." /></Field>
                  <Field label="Current issues or concerns" name="current-issues" wide><textarea id="tune-current-issues" name="current-issues" rows="3" maxLength="4000" placeholder="Drivability concerns, warning lights, known mechanical issues, or previous tuning work." /></Field>
                  <Field label="Preferred timeframe" name="timeframe" wide maxLength="180" placeholder="e.g. flexible, before a track event, or build still in progress" />
                </div></details>
              </fieldset>
              {status === 'error' && <div className="tune-error" role="alert" ref={statusRef} tabIndex="-1"><strong>Your request could not be confirmed.</strong><p>Your entries are still here. Please try again, or email <a href={emailLink("Request a Tune", "tuning")}>{inbox.tuning}</a>. If the connection timed out, check with us before submitting again.</p></div>}
              <div className="tune-send"><p>Your details are used to review and respond to this tuning inquiry. Please share calibration files and logs after we discuss your setup.</p><button className="tune-submit" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending request…' : 'Send tuning request'}<span aria-hidden="true">→</span></button><span className="tune-send-status" role="status" aria-live="polite">{status === 'sending' ? 'Please wait while your request is sent.' : ''}</span></div>
            </div>
            <aside className="tune-next" aria-labelledby="tune-next-title">
              <p className="tune-kicker">WHAT HAPPENS NEXT</p>
              <h2 id="tune-next-title">After your request</h2>
              <ol>
                <li><strong>We review the setup.</strong><span>We’ll look at your vehicle, modifications, fuel and goals.</span></li>
                <li><strong>We confirm the approach.</strong><span>{
                  service === tuningOptions[0] ? 'We’ll check the hub setup and discuss what you need to bring to the shop.'
                  : service === tuningOptions[1] ? 'We’ll review the drivetrain and tire setup for the Mustang MD500 and confirm the paperwork for your session.'
                  : service === tuningOptions[2] ? 'We’ll confirm ECU and software compatibility and explain how to share your calibration and logs.'
                  : 'We’ll help you choose between the hub dyno, AWD chassis dyno and remote tuning.'
                }</span></li>
                <li><strong>We agree on next steps.</strong><span>We’ll discuss scope, pricing and timing with you. Sending this form doesn’t book an appointment.</span></li>
              </ol>
              <a href="/tuning-prep" target="_blank" rel="noopener">Prep checklist (new tab) <span aria-hidden="true">↗</span></a>
              {service === tuningOptions[0] && <a href="/dyno" target="_blank" rel="noopener">Hub dyno waiver (new tab) <span aria-hidden="true">↗</span></a>}
            </aside>
          </div>
        </div>
      </form>}
    </section>
    <section className="tune-contact tune-shell"><div><p className="tune-kicker">PREFER A CONVERSATION?</p><h2>Let’s start there.</h2></div><div><a href={emailLink("Request a Tune", "tuning")}>{inbox.tuning} <span aria-hidden="true">↗</span></a><a href="tel:+14846331483">484-633-1483</a><p>Germansville, Pennsylvania</p></div></section>
  </div>;
}
