// Preview contact routing. Change the destinations here after mailbox verification.
// Netlify form notifications are configured separately, per project.
const temporary = 'efitrix@gmail.com';
export const inbox = { general: temporary, fuel: temporary, tuning: temporary };
export function emailLink(subject, type = 'general', message = '') {
  const body = message ? '&body=' + encodeURIComponent(message.replace(/\r?\n/g, '\r\n')) : '';
  return 'mailto:' + inbox[type] + '?subject=' + encodeURIComponent(subject) + body;
}

export function fuelEmail(subject, brand = 'Race fuels') {
  const body = `Fuel brand: ${brand}\n\nName:\nVehicle / engine:\nBoost or compression:\nCurrent fuel and fuel system:\nIntended use (street / track / competition):\n${brand} or competitor part number (if known):\nQuantity, if requesting a quote:\nPickup or delivery preference:\nQuestions / goals:\n`;
  const topic = subject.includes(brand) ? subject : brand + ' — ' + subject;
  return emailLink(topic, 'fuel', body);
}

export const tuningOptions = ['Hub dyno tuning', 'AWD chassis dyno tuning', 'Remote tuning', 'Help me choose'];
export const requestLink = option => '/request-tune?service=' + encodeURIComponent(tuningOptions[option]) + '#tune-details';
export const fuelTabs = ['overview', 'quote', 'e85', 'data'];
export function fuelIndex(search) {
  return Math.max(0, fuelTabs.indexOf(new URLSearchParams(search).get('fuel')));
}
export function normalizePath(path) {
  return path.replace(/\/+$/, '') || '/';
}
export const titles = {
  '/': 'Professional Tuning & Airflow Research',
  '/services': 'Tuning & Airflow Services',
  '/equipment': 'Equipment & Facilities',
  '/new-products': 'New Products',
  '/our-work': 'Our Work',
  '/about': 'About EFItrix',
  '/contact': 'Contact',
  '/race-fuels/vp': 'VP Racing Fuels',
  '/fuel-factory': 'Fuel Factory Race Fuels',
  '/request-tune': 'Request a Tune',
  '/tuning-prep': 'Tuning Prep Checklist',
  '/dyno': 'Dyno Waiver',
  '/emissions': 'Emissions & Compliance',
};
