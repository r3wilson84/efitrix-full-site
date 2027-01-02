import React, {useEffect, useState} from 'react';
import Photo from './Photo.jsx';
import {emailLink,inbox,requestLink} from './site.mjs';
import {remotePolicy} from './booking-preview.mjs';
import './policies.css';

const shop = [
  ['deposits', 'Tuning deposits',<>
    <p>We review every request before we reserve dyno time or a remote session. For individual bookings, pay the deposit or apply a waiver code within <strong>24 hours</strong> of approval or before tuning starts, whichever comes first. We credit what you pay toward your final invoice.</p>
    <dl className="pl-rates">
      <div><dt>Individual tuning session</dt><dd>$100</dd></div>
      <div><dt>Tuning with a startup base file <small>One deposit covers both the file and the session</small></dt><dd>$250</dd></div>
      <div><dt><a href="#billing">Shop bookings</a><small>Includes startup file requests</small></dt><dd>$0</dd></div>
      <div><dt>Consultation or scheduled build drop-off</dt><dd>No tuning deposit</dd></div>
    </dl>
    <p>We invoice verified shops directly. No tuning deposit is required. Custom parts have a separate deposit.</p>
  </>],
  ['changes', 'Scheduling & cancellations',<>
    <p>Appointments start between 9 AM and 2 PM Eastern, Monday through Friday. When booking or rescheduling online, choose a time <strong>at least 24 hours ahead</strong>. This applies to every service, including consultations and build drop-offs. Only Ryan can schedule an earlier opening. <a href="tel:+14846331483">Call the shop</a> to ask about availability.</p>
    <p>Wait for confirmation before making the trip. Alternate offers expire after 24 hours or when the session starts, whichever comes first. For individual tuning bookings, the deposit window starts when you accept. An expired hold releases the time.</p>
    <h3>Need a different day?</h3>
    <p>Use your appointment link to request a change. We keep your confirmed time while we review it. If you lost your link, use the email you booked with on the <a href="/schedule?visit=change#visit-panel">change request form</a>.</p>
    <aside className="pl-callout"><h3>Dyno cancellations under 24 hours</h3>
      <p>If you cancel less than 24 hours before your dyno appointment, you forfeit the deposit you actually paid. We may make an exception for first-time customers. If you booked through a shop or used a waiver code and paid no deposit, there’s nothing to forfeit.</p></aside>
    <p>For earlier cancellations, remote sessions or questions about a refund or transfer, <a href="/contact">contact the shop</a> so we can review your booking.</p>
  </>],
  ['build-sheet', 'Build sheets & startup files',<>
    <p>Submit your build sheet and readiness checks <strong>at least 48 hours before your session</strong>. For sessions within 48 hours, submit both with your request. Include your ECU, injectors, fuel, engine details and recent changes.</p>
    <p>Email reminders are scheduled for 72 and 24 hours before tuning, then 7 AM Eastern on tuning day. You’ll get only the reminders scheduled after you submit your sheet.</p>
    <h3>Need a file to start the car?</h3>
    <p>Complete the build sheet when you request the appointment. Identify your ECU and send the current base or original equipment (OE) file through your private appointment link. Finish the remaining readiness checks after you receive the startup file.</p>
    <p><a href="/tuning-prep">Review the tuning prep checklist →</a></p>
  </>],
  ['remote-tuning', 'Remote tuning & revisions',<>
    <p>{remotePolicy}</p>
    <p><a href={requestLink(2)}>Request remote tuning →</a></p>
  </>],
  ['dyno-fees', 'Dyno waiver & fees',<>
    <p>One waiver covers both our hub dyno and AWD chassis dyno. Select the setup and vehicle use that apply to your visit. Review the full waiver before testing.</p>
    <h3>If the car has to come off the dyno</h3>
    <p>The waiver sets a <strong>$200 fee plus additional costs</strong> if, after loading or connecting the vehicle, we have to remove it because a mechanical or electrical fault, defective part, failure, or incorrect setup or installation prevents tuning.</p>
    <h3>Repairs during your session</h3>
    <p>We bill repairs for mechanical issues during scheduled dyno time at <strong>$125 per hour</strong> for time worked, in addition to the tune.</p>
    <p><a href="/dyno">Read the combined dyno waiver →</a></p>
  </>],
  ['billing', 'Shop billing & custom parts',<>
    <p>Booking for a shop? Enter your business name and booking email. Add a PO number if you’d like it on the invoice. We verify the shop contact before approving the appointment.</p>
    <p>Shops pay <strong>no tuning deposit</strong>, including for startup files. We invoice the shop directly. Each vehicle still needs its own build sheet.</p>
    <h3>Made-to-order parts</h3>
    <p>Custom parts always require a separate deposit, even for shops with approved billing. Ask us to confirm the amount, lead time and cancellation terms for your order before committing.</p>
    <p><a href="/schedule">Request a quote or schedule work →</a></p>
  </>],
  ['site-use', 'Vehicle & website use',<>
    <p>Tell us how you use the vehicle, including any street driving. We support compliant street cars and closed-course competition builds. We won’t disable emissions controls or suppress faults caused by their removal. <a href="/emissions">Review our emissions policy.</a></p>
    <p>Project photos and dyno results describe individual builds. Ask us to confirm fitment, pricing and availability for your vehicle. A quote request or fuel inquiry doesn’t reserve a part, fuel or shop time.</p>
    <p>Use the portal only for vehicles and files you’re authorized to manage. Keep your appointment link private. See <a href="/privacy">how we handle your information</a>.</p>
  </>]
];

const privacy = [
  ['information', 'Information you share',<>
    <p>When you ask EFItrix for a quote, request fuel or schedule work, we use the details you provide to answer you and plan the job. What we collect depends on the request.</p>
    <dl className="pl-data">
      <div><dt>Contact &amp; scheduling</dt><dd>Name, email, phone number, requested dates, service, messages and the date and version of the Shop Policies you acknowledged. Fuel inquiries include the blend, quantity and pickup needs.</dd></div>
      <div><dt>Vehicle &amp; tuning</dt><dd>Year, make, model, ECU, modifications, build sheets, readiness checks, waiver records and files you provide for the appointment.</dd></div>
      <div><dt>Shop &amp; billing</dt><dd>Business name, booking contact, PO number, billing approval and deposit status. Keep card numbers and passwords out of forms and uploads.</dd></div>
    </dl>
    <aside className="pl-callout"><h3>While this site is in preview</h3><p>Use fictional details, test signatures and sample files. Quote, schedule-change and fuel forms can reach the shop. Private dashboards save records. Sample dashboards reset on reload. The payment demo takes no money. Signed test waivers are marked for review only.</p></aside>
    <p>The shop dashboard can also save a copy of new quote, appointment change and fuel requests, their status and private reply drafts.</p>
    <p>For a signed test waiver, we save the typed or drawn signature, signing location, vehicle, notes, date, time and terms with the appointment. Previous signed versions stay with the visit when you sign again after a time change.</p>
  </>],
  ['files', 'Private links & tuning files',<>
    <p>We use build details, logs and calibration files to review your setup, prepare the requested work and exchange relevant files with you. Send only what’s needed for that vehicle. Shops should have permission to share customer details and files.</p>
    <p>Anyone with a valid private appointment link may be able to see the visit and download its files. Preview links expire after seven days. Use <strong>Close private visit</strong> on shared devices. If a link reaches the wrong person, <a href="#contact">contact EFItrix</a> so we can revoke it.</p>
    <p>Dashboard links open once within 15 minutes. An individual dashboard shows personal visits for that booking email. A partner dashboard shows visits for the approved shop name and email. Keep these links private. Sign out before leaving a shared device.</p>
    <p>The preview does not scan uploaded files for malware. Use sample files only. Never send a real calibration through a public quote or contact form.</p>
  </>],
  ['providers', 'Hosting, calendar & email',<>
    <p><strong>Netlify</strong> hosts this site, processes forms and provides the database used for private test appointments and files. Hosting requests can include your IP address, browser details and the page requested.</p>
    <p><strong>Google Calendar</strong> lets us check when the shop owner is busy without reading personal event details. On a separate shop calendar, EFItrix creates and updates events with the service, vehicle, appointment time and a link to the private record.</p>
    <p><strong>Google sign-in and Gmail.</strong> We verify the owner’s Google identity to control dashboard access. The shop database stores the account identifier, calendar ID and encrypted connection tokens. Gmail permission is send-only. We use it for owner alerts and test messages. Customer email delivery is off in this preview.</p>
    <p>The owner can revoke these connections in their Google account. For questions about stored connection data, <a href="#contact">contact the shop</a>. See <a href="https://www.netlify.com/privacy/" rel="noreferrer" target="_blank">Netlify’s privacy policy ↗</a> and <a href="https://policies.google.com/privacy" rel="noreferrer" target="_blank">Google’s privacy policy ↗</a>.</p>
  </>],
  ['browser', 'Cookies & browser storage',<>
    <p>We use separate cookies for the shop owner and portal sessions. A customer or shop partner dashboard session lasts up to one hour. Your tab remembers which dashboard is open and can remember checklist progress, a sample waiver and private visit access. Closing a visit clears its access key from that tab.</p>
    <p>If EFItrix gives you a booking test link, the tab holds its key while you choose a time. The link allows one fictional request and expires in one hour. Keep it private.</p>
    <p>Your browser requests fonts from Google. If you follow a link to Instagram or another site, that service handles your visit under its own privacy policy.</p>
  </>],
  ['retention', 'Record retention & requests',<>
    <p>Closing a browser tab or letting a private link expire doesn’t erase a form submission, an appointment, its files or email already received by the shop. The preview has no fixed automatic deletion schedule for those records.</p>
    <p>To ask what we have, correct a record or request deletion, contact us from your booking email and include the vehicle and appointment date. We may need to verify your identity or your authority to act for a shop before making changes. We’ll explain what we can update or remove.</p>
  </>]
];

function Icon({name}){
  const paths={
    print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
    arrow:'M5 12h14m-6-6 6 6-6 6',
    down:'M12 4v16m-6-6 6 6 6-6',
    wallet:'M3 5h18v14H3zM3 10h18M7 15h3',
    time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
    sheet:'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6M9 16h5',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    mail:'M3 5h18v14H3zM3 5l9 8 9-8'
  };
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
const policyShortcuts=[
  ['deposits','wallet','$100 / $250','Tuning deposits'],
  ['changes','time','24 hours','Dyno cancellation cutoff'],
  ['build-sheet','sheet','48 hours','Standard build sheet deadline']
];
const privacyShortcuts=[
  ['information','sheet','Your details','What we collect'],
  ['files','lock','File access','Private appointment links'],
  ['contact','mail','Requests','Ask to change a record']
];
function Guide({isPrivacy=false}){
  const sections=isPrivacy?privacy:shop;
  const shortcuts=isPrivacy?privacyShortcuts:policyShortcuts;
  const [current,select]=useState(sections[0][0]);
  useEffect(()=>{
    const targets=sections.map(([id])=>document.getElementById(id));
    const update=()=>{
      const active=targets.filter(t=>t.getBoundingClientRect().top<=185).at(-1);
      select((active||targets[0]).id);
    };
    update();
    window.addEventListener('scroll',update,{passive:true});
    return ()=>window.removeEventListener('scroll',update);
  },[sections]);
  return <article className={'pl'+(isPrivacy?' pl-privacy':'')} id="policy-top">
    <header className="pl-hero">
      <div className="shell">
        <div className="pl-photo"><Photo src={isPrivacy?'/shop/cover-coil.jpg':'/shop/havik-viper-9l.jpg'} sizes="(max-width: 720px) 100vw, 66vw"/></div>
        <div className="pl-kicker">EFItrix &nbsp; / &nbsp; Customer guide &nbsp; / &nbsp; Draft</div>
        <h1>{isPrivacy?<>Privacy <em>policy</em></>:<>Shop <em>policies</em></>}</h1>
        <p>{isPrivacy?'What happens to your information when you request a quote, book a session or share a calibration file.':'What to pay, when to send your build sheet and how to change your appointment.'}</p>
      </div>
    </header>
    <div className="pl-summary"><div className="shell">
      {shortcuts.map(([id,icon,value,label])=><a key={id} href={'#'+id}><Icon name={icon}/><span><b>{value}</b><small>{label}</small></span><Icon name="down"/></a>)}
    </div></div>
    <div className="shell pl-grid">
      <aside className="pl-side">
        <details className="pl-jump">
          <summary>On this page</summary>
          {sections.map(([id,title])=><a key={id} href={'#'+id} onClick={event=>{event.currentTarget.closest('details').open=false}}>{title}</a>)}
        </details>
        <nav aria-label="On this page">
          <p className="pl-cap">On this page</p>
          {sections.map(([id,title],i)=><a key={id} href={'#'+id} aria-current={current===id?'location':undefined}><span>0{i+1}</span>{title}</a>)}
        </nav>
        <div className="pl-tools">
          <a href={isPrivacy?'/shop-policies':'/privacy'}>{isPrivacy?'Shop policies':'Privacy policy'}<Icon name="arrow"/></a>
          <button type="button" onClick={()=>window.print()}><Icon name="print"/>Print / Save PDF</button>
        </div>
      </aside>
      <div className="pl-copy">
        {sections.map(([id,title,body],i)=><section key={id} id={id} aria-labelledby={'h-'+id}>
          <h2 id={'h-'+id}><span aria-hidden="true">0{i+1}</span>{title}</h2>{body}
        </section>)}
        <div id="contact" className="pl-support">
          <h2>{isPrivacy?'Ask about your records':'Questions about your booking?'}</h2>
          <p>{isPrivacy?'Send your name and appointment date. Leave out passwords, attachments and private links.':'Have your appointment date and vehicle details handy so we can look up the right visit.'}</p>
          <div><a href={emailLink(isPrivacy?'Privacy request':'Shop policy question')}>{inbox.general} ↗</a><a href="tel:+14846331483">484-633-1483</a></div>
        </div>
        <div className="pl-end"><span>Review draft · {isPrivacy?'December 31, 2026':'January 1, 2027'}</span><a href="#policy-top">Back to top ↑</a></div>
      </div>
    </div>
  </article>;
}
export function ShopPolicies(){return <Guide/>}
export function Privacy(){return <Guide isPrivacy/>}
