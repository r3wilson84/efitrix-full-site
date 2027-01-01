import { needsDynoWaiver } from './shop-hours.mjs';

// Reflowable transcript of the three-page draft. Pin the PDF and text together.
export const edition = 'DYN-01';
export const templateHash = 'cde495a1b0390b29b6aaef753bcdbd3d20117acd6276a9efaacf9ca1d9bcb00a';
export const pages = [
  {
    "title": "Waiver, disclaimer & absolute release",
    "lines": [
      [
        "p",
        "This waiver applies to the vehicle and dyno session identified below. Read all three pages before signing."
      ],
      [
        "h3",
        "Dyno for this appointment"
      ],
      [
        "p",
        "Mark the setup for this session. If the setup is undecided or changes, confirm it with EFItrix and update the selection before testing."
      ],
      [
        "h3",
        "Customer authorization and vehicle condition"
      ],
      [
        "p",
        "I am the customer and have full authority to authorize testing and tuning of this vehicle and to enter into this waiver and release. I have completed the appropriate mechanical and electrical checks. I know the condition of the vehicle and represent that it is fit for full-power, full-throttle testing on the selected dynamometer."
      ],
      [
        "p",
        "I understand that EFITrix, LLC does not know or assume knowledge of my vehicle’s condition. I have checked all fluids against the engine builder’s specifications, disclosed any history of overheating and told the operator if the engine is not fully broken in."
      ],
      [
        "h3",
        "Conditions to tell the operator about"
      ],
      [
        "p",
        "Record any relevant history, recent repairs or concerns here. If none, write “None.”"
      ]
    ]
  },
  {
    "title": "Testing risks & financial terms",
    "lines": [
      [
        "h3",
        "Dynamometer testing"
      ],
      [
        "p",
        "I understand that testing and tuning may include wide-open throttle and maximum performance. The load can be similar to track use. I accept the risk of personal injury, mechanical or electrical failure, and damage to my engine, powertrain, driveline, wheels or other vehicle components."
      ],
      [
        "p",
        "Hub dyno. The driven wheels are removed and the dyno is connected to the hubs. Loads are transmitted through the hubs, adapters and fasteners. These parts, bearings or driveline components may fail."
      ],
      [
        "p",
        "AWD chassis dyno. The tires turn on rollers while the vehicle is restrained. Tires or wheels can fail, traction can be lost, restraints can shift or fail, and the vehicle can move. Testing can also stress the AWD system, differentials and transfer case."
      ],
      [
        "h3",
        "Assumption of risk and release"
      ],
      [
        "p",
        "I authorize EFITrix, LLC and its employees to operate the vehicle as described above on the hub dyno or AWD chassis dyno selected on page 1. EFITrix, LLC may decline or discontinue dyno services at any time for any reason."
      ],
      [
        "strong",
        "I accept full and sole responsibility for the risks of the selected testing and tuning. To the extent permitted by law, I release EFITrix, LLC and its officers, owners, managers and staff from liability for injury to me, damage to my vehicle or other losses arising from this dyno work, whether occurring before, during or after a run. This release does not cover liability that cannot lawfully be waived."
      ],
      [
        "p",
        "I agree to pay for damage or losses EFITrix, LLC incurs directly or indirectly because of mechanical or electrical failure of my vehicle, including damage to either dynamometer, the building or shop equipment."
      ],
      [
        "h3",
        "Fees and cancellation"
      ],
      [
        "p",
        "Vehicle cannot be tuned. I agree to pay a flat $200.00 fee plus any additional costs if, after loading or connecting the vehicle, it must be removed from the dyno because it cannot be tuned due to a mechanical or electrical fault, defective parts, mechanical failure or incorrect configuration or installation."
      ],
      [
        "p",
        "Repairs. If mechanical issues arise during tuning, repairs performed during my scheduled dyno session are billed at $125.00 per hour for actual time worked, in addition to the tuning cost."
      ],
      [
        "p",
        "Cancellation. If I cancel less than 24 hours before the scheduled appointment, I forfeit the deposit I actually paid for that appointment. EFITrix, LLC may waive this forfeiture for first-time customers. If my deposit was waived, there is no deposit to forfeit."
      ]
    ]
  },
  {
    "title": "Vehicle use & signature",
    "lines": [
      [
        "h3",
        "How the vehicle will be used"
      ],
      [
        "p",
        "Mark one box. My selection reflects how I will use this vehicle."
      ],
      [
        "p",
        "For street use, including trips to the track, I request only work consistent with applicable road-use, safety and emissions requirements."
      ],
      [
        "p",
        "If I select competition only, I confirm this vehicle is for closed-course competition. I will not drive it on public roads in its competition-only configuration."
      ],
      [
        "h3",
        "Emissions and equipment"
      ],
      [
        "p",
        "I understand that EFITrix, LLC will not disable emissions controls or suppress check engine lights or fault codes caused by removing emissions equipment, including catalytic converters, exhaust gas recirculation (EGR) or secondary air systems."
      ],
      [
        "p",
        "A competition or off-road designation does not by itself exempt a vehicle from emissions requirements. This waiver does not authorize work that violates applicable federal, state or local law."
      ],
      [
        "h3",
        "Customer acknowledgment"
      ],
      [
        "strong",
        "I have read all three pages, including the risks, release of liability, fees and cancellation terms on page 2. I understand and accept these terms for the vehicle and dyno selected on page 1. I have had an opportunity to ask questions before authorizing testing and tuning."
      ],
      [
        "p",
        "I declare under penalty of perjury under the laws of Pennsylvania that the foregoing is true and correct."
      ]
    ]
  }
];
export const uses = ['Street use (including track days)', 'Competition only'];
export const setups = ['Hub dyno','AWD chassis dyno'];
export const reviewText = 'I reviewed all three pages and the vehicle information for this fictional appointment.';
export const consentText = 'I agree to sign electronically and save my test signature with this appointment. This preview has no legal effect.';
export const maxInkPoints = 1600;
export const maxInkStrokes = 48;
export function currentSigned(r) {
  const doc=r.signedWaiver;
  if(!doc || doc.id!==r.id || doc.start!==(r.booked?.start??r.start) ||
    doc.service!==r.service || doc.edition!==edition || doc.templateHash!==templateHash ||
    doc.name!==r.name || doc.year!==r.year || doc.make!==r.make || doc.model!==r.model) return null;
  return doc;
}
export function validInk(strokes) {
  if(!Array.isArray(strokes)||!strokes.length||strokes.length>maxInkStrokes)return false;
  let count=0,length=0;
  for(const stroke of strokes){
    if(!Array.isArray(stroke)||stroke.length<2||(count+=stroke.length)>maxInkPoints)return false;
    let prev;
    for(const pt of stroke){
      if(!Array.isArray(pt)||pt.length!==2||!pt.every(Number.isInteger)||
        pt[0]<0||pt[0]>800||pt[1]<0||pt[1]>180)return false;
      if(prev)length+=Math.hypot(pt[0]-prev[0],pt[1]-prev[1]);
      prev=pt;
    }
  }
  return length>20;
}
const canonical=value=>value.trim().replace(/\s+/g,' ').toLowerCase();
export function matchesSigner(name,signer) {
  return typeof signer==='string' && signer.trim().length>1 && signer.length<=120 &&
    !/[\x00-\x1f\x7f]/.test(signer) && canonical(name)===canonical(signer);
}
export function setupFor(service) {
  if (service.startsWith('Hub')) return setups[0];
  if (service.startsWith('AWD')) return setups[1];
  return '';
}
export function currentDemo(r) {
  // Old simulated copies are history only once an appointment has been saved.
  return !r.revision && !r.signedWaiver && r.waiverDemo?.edition===edition && r.waiverDemo.start===(r.booked?.start??r.start) ? r.waiverDemo : null;
}
export function canSimulate(r) {
  return r.status==='confirmed' && needsDynoWaiver(r.service) && !r.consultation &&
    !!r.sheet && !!r.ready && (!r.baseFile || !!r.delivered) && !r.waiver && !currentDemo(r) && !currentSigned(r);
}
// Only accept fixed choices. No customer ink, signature image or user-supplied identity.
export function specimen(r,input,at) {
  if (!canSimulate(r) || input.edition!==edition || input.start!==r.start ||
    input.reviewed!==true || input.consent!==true || input.mark!=='SAMPLE' ||
    !uses.includes(input.use) || !setups.includes(input.setup) ||
    (setupFor(r.service) && input.setup!==setupFor(r.service))) return null;
  const {id,start,name,year,make,model}=r;
  return {id,start,name,year,make,model,edition,at,setup:input.setup,use:input.use,
    reviewed:true,consent:true,mark:'SAMPLE',simulation:true};
}
