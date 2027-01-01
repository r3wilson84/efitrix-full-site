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
  '/shop-policies': 'Shop Policies | Deposits, Scheduling & Dyno Fees',
  '/privacy': 'Privacy Policy | Appointments, Vehicle Data & Files',
  '/customer-portal': 'Customer Portal',
  '/admin': 'Shop Dashboard',
  '/': 'Dyno Tuning & Airflow Research in Germansville, PA',
  '/services': 'Dyno Tuning, Remote Tuning & Engine Services',
  '/equipment': 'Hub Dyno, Mustang MD500 AWD & Flow Bench',
  '/new-products': 'Gen 3 Viper ITBs & CNC Valve Covers in Development',
  '/our-work': 'Dyno Builds, Porting & Engine Gallery',
  '/faq': 'Shop FAQ | Dyno Tuning, Pricing, Prep & Deposits',
  '/about': 'About Ryan Wilson & EFItrix',
  '/contact': 'Contact the Shop in Germansville, PA',
  '/race-fuels/vp': 'VP Racing Fuels | Blend Selection & Quotes',
  '/fuel-factory': 'Fuel Factory Race Fuels | E85 & Fuel Quotes',
  '/schedule': 'Schedule an Appointment or Request a Quote',
  '/request-tune': 'Request Hub, AWD or Remote Tuning',
  '/tuning-prep': 'Dyno & Remote Tuning Prep Checklist',
  '/dyno': 'Hub & AWD Chassis Dyno Waiver',
  '/emissions': 'Emissions & Vehicle Use for Tuning',
};

export const platforms = [
  { key:'viper', label:'Dodge Viper' },
  { key:'corvette', label:'Corvette' },
  { key:'ford', label:'Ford' },
  { key:'other', label:'Other builds' },
];

export const quoteLink = (key = 'general') => '/schedule?quote=' + key + '#visit-panel';
export function quoteFromSearch(search) {
  const key = new URLSearchParams(search).get('quote');
  if (key === 'general') return { label:'' };
  return platforms.find(option => option.key === key);
}
