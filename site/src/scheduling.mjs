export const appointmentTypes = [
  { id: 'consultation', label: 'Consultation', detail: 'Talk through a build, a parts list or a drivability issue.', prompt: 'What would you like to discuss?', note: 'Let us know whether you prefer a call or a visit to the shop.' },
  { id: 'dyno', label: 'In-shop dyno appointment', detail: 'Hub dyno or Mustang MD500 AWD in Germansville.', prompt: 'Engine, drivetrain and current setup', note: 'For AWD, include your transmission and tire sizes front and rear so we can check fit.' },
  { id: 'remote', label: 'Remote dyno tuning', detail: 'Coordinate a session with your local dyno operator.', prompt: 'Dyno location, time zone and ECU', note: 'Tell us which dyno you’ll use, who is operating it and what logging software you have.' },
  { id: 'drop-off', label: 'Build drop-off', detail: 'Arrange delivery of a vehicle for a planned build.', prompt: 'Build details and arrival plans', note: 'Include the work we discussed and whether the car will arrive on a trailer.' },
  { id: 'quote', label: 'Request a quote', detail: 'Get pricing without reserving shop time.', prompt: 'What would you like priced?', note: 'Include the work you want, key parts or modifications and your goals.' },
  { id: 'change', label: 'Change an appointment', detail: 'Ask to reschedule or cancel an existing visit.', prompt: 'What needs to change?', note: 'Use the email from your original request. Your current appointment stands until we confirm the change.' },
];

export const quoteTypes = [
  ['Tuning', 'Dyno or remote calibration', 'Tell us about your ECU, modifications, fuel and power goals.'],
  ['Engine build', 'Assembly or a complete build', 'What engine are you starting with? Include parts on hand and how you’ll use the vehicle.'],
  ['Porting', 'Cylinder heads or manifold', 'Include the casting or part number if known, the engine size and your airflow goals.'],
  ['Custom parts', 'Made to order', 'Describe the part, quantity, fitment and any dimensions you already know.'],
  ['Wiring & electronics', 'Race car wiring or ECU setup', 'Tell us about the ECU, harness, sensors and accessories you need wired.'],
  ['Other project', 'More than one service or unsure', 'Tell us what you’re building, what’s already done and where you need help.'],
];

import { earliestCustomerStart, firstStart, isWeekday, lastStart, slotStart } from './shop-hours.mjs';
export const bookingPages = {
  consultation:'/request-tune?service=Help%20me%20choose#tune-details',
  'drop-off':'/request-tune?service=Build%20drop-off#tune-details'
};
export function firstPreference(date,now=Date.now()){
  if(!isWeekday(date))return null;
  const wait=Math.max(0,Math.ceil((earliestCustomerStart(now)-slotStart(date,firstStart))/60000));
  const minutes=firstStart*60+wait;
  if(minutes>lastStart*60)return null;
  return [Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export function validPreference(date,time='',now=Date.now()){
  const first=firstPreference(date,now);
  return first!==null && (!time || (/^\d{2}:[0-5]\d$/.test(time) && time>=first && time<='14:00'));
}

export function shopDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = type => parts.find(part => part.type === type).value;
  return [get('year'), get('month'), get('day')].join('-');
}

export function monthCells(month) {
  const start = new Date(month + '-01T12:00:00Z');
  const end = new Date(start);
  end.setUTCMonth(start.getUTCMonth() + 1, 0);
  return [...Array(start.getUTCDay()).fill(null),
    ...Array.from({ length: end.getUTCDate() }, (_, i) => month + '-' + String(i + 1).padStart(2, '0'))];
}

export function wantsDate(id, action) {
  return id !== 'quote' && !(id === 'change' && action === 'Cancel');
}

// Reuse the preview's existing notification route and field registration.
export function appointmentPayload(form, type, now=Date.now()) {
  if (type.id === 'dyno' || type.id === 'remote') throw new Error('Tuning requires a full build sheet');
  const field = name => String(form.get(name) || '').trim();
  const action = type.id === 'change' ? field('action') : '';
  const service = [type.label, action].filter(Boolean).join(' / ');
  const request = new FormData();
  for (const key of ['name', 'email', 'phone', 'bot-field']) request.set(key, field(key));
  request.set('contact-preference', 'Email');
  request.set('service', service);
  request.set('subject', 'EFItrix request — ' + service);
  request.set('source', 'EFItrix scheduling preview');
  const quote = type.id === 'quote';
  const extra = quote ? [
    ['Work requested', 'work'], ['Build category', 'platform'], ['Target timeline', 'timeline'],
    ['Shop', 'shop'], ['Purchase order', 'po']
  ].filter(([,key])=>field(key)).map(([label,key])=>label+': '+field(key)) : [];
  request.set('goals', ['Vehicle: ' + field('vehicle'), ...extra,
    action && 'Original appointment: ' + field('original') + ' ET', field('details')].filter(Boolean).join('\n'));
  if (wantsDate(type.id, action)) {
    if(!validPreference(field('date'),field('time'),now))throw Error('Choose a weekday start at least 24 hours ahead, between 9 AM and 2 PM Eastern.');
    const first=firstPreference(field('date'),now);
    request.set('timeframe', 'Requested: ' + field('date') + ' · ' + (field('time') || (first==='09:00'?'Flexible':'Flexible from '+first)) + ' ET');
  }
  return request;
}
