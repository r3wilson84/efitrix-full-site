import { startOptions, isWeekday, noDeposit } from './shop-hours.mjs';
import { shopDate } from './scheduling.mjs';

export const remotePolicy = 'Each remote session lasts 90 minutes. If EFItrix determines that more time is needed, your tune includes up to three sessions total at no extra charge. Repairs or setup changes that require repeated rescheduling or recalibration may cost extra.';
export const demoCode = 'DEMO100';
export const acceptsCode = input => input.trim().toUpperCase() === demoCode;
export const depositFor = ({baseFile}, consultation = false) => consultation ? 0 : baseFile ? 250 : 100;

// A blank shop name means the customer just checked the shop option.
// This is display-only. Approval and billing eligibility stay on the server.
export function requestDeposit(customer) {
  if (Object.hasOwn(customer,'shop-name')) return {shop:true,label:'Shop billing',amount:0};
  return {shop:false,label:customer.baseFile?'Tuning with startup file':'Standard tuning',amount:depositFor(customer)};
}

// An offer must be available and distinct from both the request and any
// existing confirmed appointment. All three use Eastern shop time.
export function availableSlots(day, service, booked, requested, now = Date.now()) {
  return slots(day, service, now).filter(h => {
    const time = slotStart(day, h);
    return time !== booked?.start && time !== requested?.start;
  });
}

const hour = 3600000;
const zone = 'America/New_York';
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: zone, hourCycle: 'h23', hour: '2-digit'
});

// Mock slots are daytime hours in Eastern time. Convert first, then subtract
// elapsed hours so the paperwork deadline stays correct across DST changes.
export function slotStart(day, h) {
  const midday = Date.parse(day + 'T12:00:00Z');
  // Eastern midnight can have a different offset from noon on DST Sundays.
  // Use the previous evening's offset for the first two hours of the day.
  const reference = h < 2 ? midday - 12 * hour : midday;
  const localHour = Number(clock.format(reference)) - (h < 2 ? 24 : 0);
  return reference + (h - localHour) * hour;
}

export function when(time) {
  return new Date(time).toLocaleString('en-US', {
    timeZone: zone, weekday:'short', month:'short', day:'numeric', year:'numeric',
    hour:'numeric', minute:'2-digit', timeZoneName:'short'
  });
}

export function slots(day, service, now = Date.now(), allowShortNotice = false) {
  if (!isWeekday(day)) return [];
  return startOptions(service).filter(h=>{
    const start=slotStart(day,h);
    return start>now && (allowShortNotice || noDeposit(service) || start>=now+24*hour);
  });
}

export function firstDay(service, now = Date.now()) {
  let day = shopDate(new Date(now));
  while (!slots(day, service, now).length) {
    day = new Date(Date.parse(day+'T12:00:00Z')+24*hour).toISOString().slice(0,10);
  }
  return day;
}

export function startupStatus(sheet, received, delivered, ready) {
  if (!sheet) return 'Build details due now';
  if (!received) return 'Waiting for your base or OE file';
  if (!delivered) return 'With EFItrix for preparation';
  return ready ? 'Readiness submitted' : 'Ready for vehicle checks';
}

export const dueAt = start => start - 48 * hour;
export const needsSheetNow = (service,start,now=Date.now()) => Number.isFinite(start) && !noDeposit(service) && dueAt(start)<=now;
// Evaluate submission status at each send time. There is one 72-hour slot,
// shared by the paperwork notice and appointment reminder. Never catch up
// on expired slots when a sheet arrives late.
export function reminders(start, completed, now = Date.now(), consultation = false, startup = '') {
  const date = when(start);
  const confirmation = [
    { label:'72 hours before', time:start-72*hour, copy:'Thanks for sending your build sheet. Your EFItrix appointment is coming up on '+date+'.' },
    { label:'24 hours before', time:start-24*hour, copy:'Your appointment is tomorrow, '+date+'. Please review your preparation instructions.' },
    { label:'Appointment day', time:slotStart(shopDate(new Date(start)),7), copy:'We’ll see you today for your EFItrix appointment at '+date+'.' }
  ];
  const paperwork = [
    { label:'7 days before', time:start-168*hour, copy:'Please submit your build sheet by '+when(dueAt(start))+' so we can review your setup.' },
    { label:'72 hours before', time:start-72*hour, copy:'Your build sheet is due by '+when(dueAt(start))+'. Please submit it or contact us if you need help.' }
  ];
  // Keep one email per reminder window. A submitted startup build never
  // triggers another build-sheet request, even while the file is pending.
  if (completed && startup) {
    const note = {
      'Waiting for your base or OE file':' Please upload your current base or OE file so we can prepare your startup file.',
      'With EFItrix for preparation':' We’ll let you know when your startup file is ready.',
      'Ready for vehicle checks':' Please finish your readiness checks before the session.'
    }[startup] || '';
    for (const item of confirmation) item.copy += note;
  }
  const notices = consultation ? [{label:'24 hours before',time:start-24*hour,copy:'Your appointment is tomorrow, '+date+'.'}]
    : completed ? confirmation : paperwork;
  return [
    ...notices.filter(item=>item.time>now && item.time<start),
    { label:'After the session', copy:'Thanks for choosing EFItrix. How did we do? We’d appreciate a review.' }
  ];
}
