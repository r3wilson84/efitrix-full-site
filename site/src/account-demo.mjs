import {slots,slotStart,firstDay} from './booking-preview.mjs';
import {durationFor} from './shop-hours.mjs';

// Fictional, read-only examples. No customer lookup or storage.
export const garage=[
  {id:'viper',title:'2017 Dodge Viper',photo:'viper-special',engine:'8.4 L V10',ecu:'Factory PCM',fuel:'93 octane',mods:'Headers and intake',gearbox:'6-speed manual'},
  {id:'z06',title:'2008 Corvette Z06',photo:'c6z-lingenfelter',engine:'7.0 L LS7',ecu:'E38',fuel:'93 octane',mods:'Camshaft, headers and intake',gearbox:'6-speed manual'}
];
export const history=[
  {vehicle:garage[1],date:'Oct 16, 2026',service:'Hub dyno tuning',invoice:'EF-1976',total:650,
    note:'Reviewed the camshaft and injector data, then checked idle and part-throttle response on the hub dyno.',
    files:[['Z06 · Final calibration','CAL','Final file from the October hub session.'],['Z06 · Dyno log','CSV','Recorded channels include engine speed, throttle position and lambda.']]},
  {vehicle:garage[0],date:'Jun 12, 2026',service:'Remote tuning',invoice:'EF-1824',total:375,
    note:'Reviewed cold-start behavior and light-load drivability after the intake and header changes.',
    files:[['Viper · Startup log','CSV','The first cold start after the intake change.'],['Viper · Remote calibration','CAL','Calibration reviewed during the June remote session.']]}
];
export const bookingServices=['Hub dyno tuning','AWD chassis dyno tuning','Remote tuning'];
export function visitOptions(service,current,now=Date.now()){
  const first=firstDay(service,now);
  const days=[];
  for(let i=0;i<28&&days.length<10;i++){
    const day=new Date(Date.parse(first+'T12:00:00Z')+i*86400000).toISOString().slice(0,10);
    const times=slots(day,service,now).filter(h=>{
      const start=slotStart(day,h),end=start+durationFor(service)*3600000;
      return current.status==='cancelled'||[current,current.booked].every(r=>!r||end<=r.start||start>=r.start+r.duration*3600000);
    });
    if(times.length)days.push({day,times});
  }
  return days;
}
