import { shopDate } from './scheduling.mjs';

export const demoCode = 'DEMO100';
export const acceptsCode = input => input.trim().toUpperCase() === demoCode;
const hour = 3600000;
const zone = 'America/New_York';
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: zone, hourCycle: 'h23', hour: '2-digit'
});

// Mock slots are daytime hours in Eastern time. Convert first, then subtract
// elapsed hours so the paperwork deadline stays correct across DST changes.
export function slotStart(day, h) {
  const midday = Date.parse(day + 'T12:00:00Z');
  return midday + (h - Number(clock.format(midday))) * hour;
}

export function when(time) {
  return new Date(time).toLocaleString('en-US', {
    timeZone: zone, weekday:'short', month:'short', day:'numeric', year:'numeric',
    hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });
}

export function slots(day, consultation = false, now = Date.now()) {
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
  if (weekday === 0 || weekday === 6) return [];
  const hours = weekday % 2 ? [9,13] : [10,14,16];
  return hours.filter(h => slotStart(day,h) > now + (consultation ? 0 : 72 * hour));
}

export function firstDay(consultation, now = Date.now()) {
  let day = shopDate(new Date(now));
  while (!slots(day, consultation, now).length) {
    day = new Date(Date.parse(day+'T12:00:00Z')+24*hour).toISOString().slice(0,10);
  }
  return day;
}

export const dueAt = start => start - 72 * hour;
export function reminders(start, completed, now = Date.now()) {
  return [
    ...(!completed ? [
      { label:'7 days before', time:start-168*hour, copy:'Please complete your build sheet so we can review your setup.' },
      { label:'72 hours before', time:dueAt(start), copy:'Your build sheet is due now. Please submit it or contact us if you need help.' }
    ] : []),
    { label:'24 hours before', time:start-24*hour, copy:'Your appointment is tomorrow. Review your session details and preparation instructions.' },
    { label:'After the session', copy:'Thanks for choosing EFItrix. How did we do? We’d appreciate a review.' }
  ].filter(item => !item.time || item.time > now);
}
