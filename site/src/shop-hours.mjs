// Appointment lengths use hours, including exact quarter-hour fractions, so
// old bookings and Google events keep the same units. Closing time is separate.
export const services=['Hub dyno tuning','AWD chassis dyno tuning','Remote tuning','Remote dyno tuning','In-shop dyno · Help me choose','Tuning consultation','Build drop-off'];
// Older shop records use the short labels shown in the dashboard demo.
const inShopDynos = new Set(['Hub dyno tuning', 'AWD chassis dyno tuning', 'In-shop dyno · Help me choose', 'Hub dyno', 'AWD chassis']);
export const needsDynoWaiver = service => inShopDynos.has(service);
export const sessionTypes = {
  dyno: { name:'Dyno tuning', duration:5, step:1 },
  remote: { name:'Remote tuning', duration:1.5, step:0.5 },
  consultation: { name:'Consultation', duration:0.25, step:0.25 },
  drop: { name:'Build drop-off', duration:0.5, step:0.5 },
};
export const category = service => ({
  'Remote tuning':'remote', 'Remote dyno tuning':'remote', 'Tuning consultation':'consultation', 'Build drop-off':'drop'
})[service] || 'dyno';
export const noDeposit = service => ['consultation','drop'].includes(category(service));
export const defaults = Object.fromEntries(Object.entries(sessionTypes).map(([key,s])=>[key,s.duration]));
export const durationFor = (service,hours) => hours?.durations?.[category(service)] ?? defaults[category(service)];
export const sessionLength = duration => duration>=2 && Number.isInteger(duration) ? duration+' hours' : duration*60+' minutes';
export const windowLabel = 'Monday–Friday, 9 AM–2 PM Eastern';
export const firstStart=9, lastStart=14;
// Use elapsed hours, even when Eastern time changes over the weekend.
export const earliestCustomerStart = now => now + 24 * 3600000;
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hourCycle: 'h23', hour: '2-digit'
});
export function slotStart(day, h) {
  const midday = Date.parse(day + 'T12:00:00Z');
  // Eastern midnight can have a different offset from noon on DST Sundays.
  const reference = h < 2 ? midday - 12 * 3600000 : midday;
  const localHour = Number(clock.format(reference)) - (h < 2 ? 24 : 0);
  return reference + (h - localHour) * 3600000;
}
export function isWeekday(day){
  const weekday = new Date(day+'T12:00:00Z').getUTCDay();
  return weekday>=1 && weekday<=5;
}
export function startOptions(service){
  const {step}=sessionTypes[category(service)];
  return Array.from({length:1+(lastStart-firstStart)/step},(_,i)=>firstStart+i*step);
}
export const startLabel=h=>(Math.floor(h)%12 || 12)+':'+String((h%1)*60).padStart(2,'0')+(h<12?' AM':' PM');
