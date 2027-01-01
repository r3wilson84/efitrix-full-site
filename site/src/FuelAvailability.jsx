import React, { useEffect, useRef, useState } from 'react';
import { emailLink } from './site.mjs';
import { fuelError, fuelSummary, shopDate } from './fuel-request.mjs';

export default function FuelAvailability({ brand, fuels, initial, close }) {
  const dialog = useRef(null);
  const [choice, setChoice] = useState(initial);
  const [state, setState] = useState('ready');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState(null);
  const busy = state === 'sending';

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  function dismiss() {
    if (!busy) {
      dialog.current.close();
      close();
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const data = {
      brand, blend: choice === 'other' ? fields.get('custom').trim() : choice,
      name: fields.get('name').trim(), email: fields.get('email').trim(),
      qty: Number(fields.get('qty')), unit: fields.get('unit'), date: fields.get('date'),
      website: fields.get('website'),
    };
    const issue = fuelError(data);
    if (issue) { setError(issue); return; }
    setError('');
    setDraft('');
    setState('sending');
    try {
      const result = await fetch('/.netlify/functions/fuel-availability', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data), credentials: 'omit', signal: AbortSignal.timeout(20000),
      });
      const response = await result.json().catch(() => null);
      if (result.ok && response?.sent === true) {
        setSent(data);
        setState('sent');
        return;
      }
      if (result.status === 429) throw new Error('Please wait a few minutes before trying again.');
      throw new Error(response?.error || '');
    } catch (problem) {
      setError(problem.name === 'Error' && problem.message || 'We couldn’t confirm delivery. Please check with EFItrix before sending again.');
      setDraft(emailLink('Fuel availability — ' + brand + ' ' + data.blend, 'fuel', fuelSummary(data)));
      setState('ready');
    }
  }

  return <dialog ref={dialog} className="rf-dialog" aria-labelledby="availability-title"
    onCancel={event => { event.preventDefault(); dismiss(); }}>
    <button type="button" className="rf-close" aria-label="Close availability form" onClick={dismiss} disabled={busy}>×</button>
    <p className="work-label">{brand}</p>
    <h2 id="availability-title">{sent ? 'Request sent' : 'Check availability'}</h2>
    {sent ? <div role="status">
      <p>We received your request for {brand} {sent.blend}. We’ll reply to <b>{sent.email}</b> with availability and timing.</p>
      <button type="button" className="rf-btn" onClick={dismiss}>Done</button>
    </div> : <>
      <p>We’ll email you to confirm stock and timing. This won’t reserve fuel or place an order.</p>
      <form onSubmit={submit} onChange={() => { setError(''); setDraft(''); }}>
        <fieldset disabled={busy}>
          <label>Fuel
            <select value={choice} required onChange={e => setChoice(e.target.value)}>
              <option value="">Select a blend</option>
              {fuels.map(f => <option key={f.name} value={f.name}>{brand} {f.name}</option>)}
              <option value="other">Other {brand} fuel</option>
            </select>
          </label>
          {choice === 'other' && <label>Fuel name or part number<input name="custom" required maxLength={60} /></label>}
          {brand === 'VP' && choice && <small>{fuels.find(f => f.name === choice)?.stocked
            ? 'Usually on hand in limited quantities.' : 'Special order · Allow about one week.'}</small>}
          <div className="rf-pair">
            <label>Quantity<input type="number" name="qty" inputMode="numeric" min="1" max="9999" required placeholder="1" /></label>
            <label>Unit<select name="unit"><option value="pails">Pails</option><option value="drums">Drums</option><option value="gallons">Gallons</option></select></label>
          </div>
          <label>Needed by <span>(optional)</span><input type="date" name="date" min={shopDate()} /></label>
          <label>Your name<input name="name" autoComplete="name" required maxLength={70} /></label>
          <label>Email for our reply<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
          <label hidden>Leave blank<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </fieldset>
        {error && <div role="alert">{error} {draft && <a href={draft}>Email EFItrix directly ↗</a>}</div>}
        <div className="policy-inline"><a href="/privacy#information" target="_blank" rel="noreferrer">How we use your details ↗</a></div>
        <button type="submit" className="rf-btn" disabled={busy}>{busy ? 'Sending…' : 'Send availability request'}</button>
      </form>
    </>}
  </dialog>;
}
