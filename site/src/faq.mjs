import { quoteLink, requestLink } from './site.mjs';
import { bookingPages } from './scheduling.mjs';
import { remotePolicy } from './booking-preview.mjs';

const change='/schedule?visit=change#visit-panel';
const remoteDyno=requestLink(2).replace('#','&appointment=1#');
const item=(id,question,answer,label,href,keywords='')=>({id,question,answer,label,href,keywords});

export const topics=[
  {id:'booking',name:'Booking & pricing',items:[
    item('tune-cost','How much does a tune cost?',
      'Two cars with the same engine can need very different amounts of dyno time. Send us the year, make, model, ECU, fuel, modifications and what you want the car to do. We’ll review the combination and quote the work before you book.',
      'Request a quote',quoteLink(),'rates price pricing estimate how much'),
    item('where-to-start','Should I book a tune or a consultation?',
      'If you’re still choosing parts or chasing a drivability problem, start with a 15-minute consultation. If the combination is settled and you know which session you need, request a tune. For pricing alone, you can ask for a quote without reserving time.',
      'Schedule a consultation',bookingPages.consultation,'help advice unsure'),
    item('session-length','How long should I set aside for my appointment?',
      'Allow four to five hours for a hub or AWD chassis dyno session at EFItrix. Remote tuning and remote dyno sessions each take 90 minutes. We schedule 15 minutes for consultations and 30 minutes for planned build drop-offs.',
      'Plan a visit','/schedule','duration turnaround'),
    item('appointment-times','When can I schedule an appointment?',
      'Appointments start Monday through Friday between 9 AM and 2 PM Eastern. A session can run past 2 PM. Request any appointment online at least 24 hours ahead, including consultations and build drop-offs. For an earlier opening, call Ryan at 484-633-1483. Wait for confirmation before arranging travel or a trailer.',
      'Choose a service','/schedule','weekdays hours availability weekend same day today short notice lead time'),
    item('confirmation','Is my appointment confirmed when I request a time?',
      'We review each request and may suggest a different time. For individual tuning visits, pay or use a waiver code within 24 hours of approval or before tuning, whichever comes first. We verify shop contacts and bill shops directly without a tuning deposit. Look for a confirmation before heading out.',
      'Request a tune','/request-tune','pending hold email'),
    item('trailer','Can I trailer my car in or drop it off early?',
      'Contact us first so we can agree on an arrival time and unloading plan. Tell us if the car runs, how low it sits and whether it can move under its own power. For a build we’ve already discussed, reserve a drop-off time.',
      'Arrange a build drop-off',bookingPages['drop-off'],'tow towing transport delivery non running')
  ]},
  {id:'tuning',name:'Dyno & remote tuning',items:[
    item('choose-dyno','Do I need the hub dyno or the AWD chassis dyno?',
      'On the hub dyno, we remove the driven wheels and connect directly to the hubs. On our Mustang MD500 AWD chassis dyno, the tires stay on the rollers. Tell us your drivetrain, transmission and tire sizes so we can check fit before you travel.',
      'Compare the two dynos','/equipment#dynos','2wd 4wd wheel drive'),
    item('remote-session','What’s the difference between remote tuning and remote dyno tuning?',
      'For remote tuning, we work with you on your calibration and data logs. For remote dyno tuning, we work with the operator at your local dyno. Tell us the location, time zone, operator and logging software when you book.',
      'Request a remote dyno session',remoteDyno,'distance local shop'),
    item('remote-revisions','How many remote sessions are included, and when do extra charges apply?',
      remotePolicy,'Review the remote tuning policy','/shop-policies#remote-tuning','revisions retune repairs changes calibration cost'),
    item('remote-gear','What do I need for remote tuning?',
      'Send us your ECU and software details first so we can check compatibility. Have your current calibration available if you have it, along with recent idle and cruise logs. If the issue only happens in a particular gear or at a certain RPM, tell us where to look.',
      'Request remote tuning',requestLink(2),'datalog logs scanner interface'),
    item('controllers','Can you tune a factory ECU or a standalone?',
      'We work with factory ECUs and standalone systems including MoTeC, Haltech, FuelTech and Holley. Send the exact controller model, software and vehicle details so we can confirm support for your setup.',
      'Explore tuning services','/services#ecu','stock ecm pcm hp tuners engine management'),
    item('street','Can I bring a street car or a competition car?',
      'We work on both. Tell us where the vehicle is registered, how you use it and what equipment has changed. If you drive it to the track, include that in your description so we can review the work for your intended use.',
      'Review vehicle use and emissions','/emissions','street legal race track')
  ]},
  {id:'prep',name:'Vehicle prep & files',items:[
    item('build-sheet','When is my build sheet due?',
      'Build sheets are due 48 hours before tuning. If the session is within 48 hours, submit your sheet with the request. If you need a startup file, always submit the sheet with your initial request.',
      'See the prep checklist','/tuning-prep','paperwork deadline'),
    item('startup','My car won’t start on the current tune. Can I get a base file?',
      'Select the startup file option when you request a tune. One $250 deposit covers both the file and session for individual customers. Verified shops pay no tuning deposit. Identify the ECU, complete the build sheet right away and send us the current base or original factory file through your appointment link. Finish the remaining readiness checks after you receive the startup file.',
      'Start a tuning request','/request-tune','oe oem start up startup basemap new build startup file'),
    item('ready','What should I check before tuning day?',
      'Check for leaks and fault codes, verify your fuel pressure and note your spark plug part number and measured gap. For a boosted car, check for boost leaks too. The checklist adapts to your session, including flex fuel and startup files.',
      'Build my checklist','/tuning-prep','turbo supercharger sensors mechanical prep'),
    item('faults','What if my car has a mechanical issue on the dyno?',
      'Call before the appointment if you notice a problem. The dyno waiver lists a $200 fee plus any additional costs if a fault or installation issue prevents tuning and the car has to come off the dyno after setup. Repairs during the session are billed separately at $125 per hour for time worked.',
      'Review the dyno waiver','/dyno','broken repairs electrical troubleshooting fee'),
    item('paperwork','Which waiver do I need to sign?',
      'The same waiver covers our hub dyno and AWD chassis dyno. Select the setup for your visit and review all three pages. The signing step follows your vehicle readiness checks. Contact us before your appointment if someone else is bringing the vehicle.',
      'Read the dyno waiver','/dyno','signature form paperwork owner')
  ]},
  {id:'deposits',name:'Deposits & changes',items:[
    item('custom-parts','Do custom parts require a deposit?',
      'Yes. We make custom parts to order, so a deposit is required even if your shop is approved for billing. This is separate from any tuning appointment deposit.',
      'Ask about custom parts','/contact','purchase order po shop billing made to order'),
    item('deposit','How much is the deposit? Does it go toward my tune?',
      'Yes. For individual bookings the standard tuning deposit is $100. If you request a startup base file, the total deposit is $250. We credit the amount paid toward your final invoice. Shop bookings, consultations and planned build drop-offs don’t require a tuning deposit.',
      'Choose a tuning session','/request-tune','price cost payment down payment'),
    item('hold','How long will you hold an approved time?',
      'Individual customers have up to 24 hours to confirm with a deposit or a waiver code. Shops don’t pay a tuning deposit. If we offer a different time, respond within 24 hours. If a deposit applies, the payment window starts when you accept. Both windows end no later than your appointment start. An expired hold releases the time for someone else.',
      'View scheduling options','/schedule','coupon discount expired'),
    item('move','How do I reschedule?',
      'Use your appointment link to request a different time. If you already have a confirmed appointment, it stays in place while we review the change. If you can’t find your link, send a change request using the same email address.',
      'Request a change',change,'move date lost email'),
    item('cancel','What happens if I cancel a dyno session?',
      'Let us know as soon as your plans change. Under the dyno waiver, cancelling less than 24 hours before your appointment forfeits the deposit you paid. We may make a first-time exception. Contact us to review your specific booking.',
      'Request a cancellation',change,'refund policy short notice')
  ]},
  {id:'shops',name:'Shop billing & POs',items:[
    item('po-number','Can my shop include a purchase order number?',
      'Yes. Choose a time, continue to the vehicle details and check “Booking for a shop?” Enter your business name and optional PO number. We keep that reference with the vehicle and appointment.',
      'Schedule shop work','/schedule','po p o invoice reference'),
    item('billing','Do shops pay a tuning deposit?',
      'No. We verify the shop name and booking email before approval and invoice the shop directly, including for startup files. A PO is optional. Custom parts are made to order and always require a deposit.',
      'Ask about shop billing','/contact#shop','po terms credit invoice commercial'),
    item('shop-paperwork','Do we still need a build sheet for a customer’s car?',
      'Yes. Complete a separate sheet for each vehicle, even if we’re billing your shop. Include the actual parts on that car, the ECU and any known issues. For an in-shop dyno visit, review the waiver and signing arrangements with us before drop-off.',
      'View the prep checklist','/tuning-prep','customer paperwork')
  ]},
  {id:'fuel',name:'Race fuels',items:[
    item('availability','Which race fuels do you keep in stock?',
      'We stock most Fuel Factory blends in Germansville. We usually have limited quantities of VP C85 and Nitro 50-50. Allow about one week for other VP special orders. Tell us the blend, quantity and pickup date so we can confirm availability before you drive over.',
      'Check fuel availability','/contact#fuels','drums order stock pickup'),
    item('flex','What fuel should I bring for a flex-fuel tune?',
      'For an in-shop flex-fuel session, arrive with five gallons of 93 octane in the tank so we can start on gasoline. Confirm the ethanol blend and quantity with us ahead of time. For a remote session, ask us which fuel to start with.',
      'Check my fuel prep','/tuning-prep','e85 gas tank ethanol'),
    item('race-e85','Should I tell you if I switch from pump E85 to race E85?',
      'Yes. Tell us the exact blend you plan to run and what was in the tank for your last tune. If you use one fuel on the street and another at the track, include both on your build sheet.',
      'Explore Fuel Factory blends','/fuel-factory','ethanol race gas')
  ]}
];

const words=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(/ +/).filter(Boolean);
export const questions=topics.flatMap(t=>t.items.map(q=>({...q,topic:t.id})));
const index=questions.map(q=>({item:q,title:words(q.question),body:words(q.answer+' '+q.keywords)}));
export function searchFaq(query){
  const terms=words(query).filter(w=>!['a','an','the','do','does','my','is','i','to','how','can','what','for'].includes(w)).map(w=>w.length>3?w.replace(/s$/,''):w);
  if(!terms.length)return [];
  const match=(list,t)=>list.some(w=>t.length<=2?w===t:w.startsWith(t));
  return index.flatMap(({item,title,body})=>{
    let score=0;
    for(const term of terms){
      if(match(title,term))score++;
      else if(!match(body,term))return [];
    }
    return [{item,score}];
  }).sort((a,b)=>b.score-a.score).map(entry=>entry.item);
}
