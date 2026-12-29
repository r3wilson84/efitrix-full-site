export const appointmentTypes = [
  { id: 'consultation', label: 'Consultation', detail: 'Talk through a build, a parts list or a drivability issue.', prompt: 'What would you like to discuss?', note: 'Let us know whether you prefer a call or a visit to the shop.' },
  { id: 'dyno', label: 'In-shop dyno appointment', detail: 'Hub dyno or Mustang MD500 AWD in Germansville.', prompt: 'Engine, drivetrain and current setup', note: 'For AWD, include your transmission and tire sizes front and rear so we can check fit.' },
  { id: 'remote', label: 'Remote dyno tuning', detail: 'Coordinate a session with your local dyno operator.', prompt: 'Dyno location, time zone and ECU', note: 'Tell us which dyno you’ll use, who is operating it and what logging software you have.' },
  { id: 'drop-off', label: 'Build drop-off', detail: 'Arrange delivery of a vehicle for a planned build.', prompt: 'Build details and arrival plans', note: 'Include the work we discussed and whether the car will arrive on a trailer.' },
  { id: 'quote', label: 'Request a quote', detail: 'Get pricing without reserving shop time.', prompt: 'What would you like priced?', note: 'Include the work you want, key parts or modifications and your goals.' },
  { id: 'change', label: 'Change an appointment', detail: 'Ask to reschedule or cancel an existing visit.', prompt: 'What needs to change?', note: 'Use the email from your original request. Your current appointment stands until we confirm the change.' },
];

// Set a public booking-page URL for each service only once its calendar is approved.
// Never expose a calendar feed, login, API key or owner edit link here.
export const bookingPages = {};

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
export function appointmentPayload(form, type) {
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
  request.set('goals', ['Vehicle: ' + field('vehicle'), action && 'Original appointment: ' + field('original') + ' ET', field('details')].filter(Boolean).join('\n'));
  if (wantsDate(type.id, action)) {
    request.set('timeframe', 'Requested: ' + field('date') + ' · ' + (field('time') || 'Flexible') + ' ET');
  }
  return request;
}
