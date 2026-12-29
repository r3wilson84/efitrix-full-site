import React, { useRef, useState } from 'react';
import { emailLink, requestLink } from './site.mjs';
import './shop.css';

const cars = [
  ['viper-special', 'Special edition Gen 5 Viper', 'Black Viper with red pinstripes, a front splitter and a high rear wing', 'Background replaced for this photo.'],
  ['c6z-lingenfelter', '2008 Lingenfelter Corvette Z06', 'Black C6 Z06 on the hub dyno with its hood and rear hatch open', '700 whp on motor alone. A dedicated fuel system supplies FNOS for the 200-shot nitrous setup.'],
  ['viper-9l', '9.0 L Gen 5 Viper', 'Black Viper connected to the red hub dyno with the hatch raised', 'Built by EFItrix and tuned on the hub dyno with a MoTeC M150.'],
  ['camaro-ls3', '1968 Camaro', 'Burgundy Camaro with the hood up and the dyno coupled to the rear hub', 'LS3-based stroker on the hub dyno. Retouched shop photo.'],
  ['f150-whipple', '2021 Ford F-150', 'White regular-cab F-150 on the hub dyno', '1,070 whp on the stock engine with a Gen 6 Whipple 3.0 L supercharger.'],
  ['viper-hub', 'Gen 5 Viper', 'Gray Viper with a dyno unit in place of the rear wheel', 'A direct connection to the rear hubs lets us test without relying on tire grip.'],
  ['chevy-ss', 'Chevrolet SS', 'Supercharged Chevy SS engine bay with a green drive belt', 'Under the hood of a 1,200 whp Chevy SS.'],
];
const manifolds = [
  ['viper-port', 'Gen 3 Viper manifold', 'Manifold flange, runners and porting tool on the bench', 'Intake porting in progress.'],
  ['holley-port', 'Holley LS3 · In progress', 'Partially ported throttle body opening on the Holley LS3 intake', 'The first cuts show where the machined surface meets the rough casting.'],
  ['holley-finished', 'Holley LS3 · Finished', 'Finished throttle body opening on the same Holley LS3 intake', 'The finished transition from the throttle body opening into the plenum.'],
];
const ports = [
  ['gen3-intake', 'Gen 3 Viper intake port', 'Ported intake passage around the valve guide on a Gen 3 Viper head'],
  ['gen3-exhaust', 'Gen 3 Viper exhaust port', 'View through the finished exhaust opening on a Gen 3 Viper cylinder head'],
  ['gen5-intake', 'Gen 5 Viper intake runner', 'Close-up of the ported runner around the Gen 5 intake valve guide'],
  ['gen5-exhaust-runner', 'Gen 5 Viper exhaust runner', 'Ported exhaust runner viewed from the manifold flange'],
  ['gen5-exhaust-guide', 'Gen 5 Viper exhaust port', 'Close-up of the exhaust port looking toward the valve guide'],
  ['gen5-exhaust-chamber', 'Gen 5 Viper chamber view', 'Looking into the exhaust port from the combustion chamber'],
];
const engines = [
  ['gen5-mahle', 'Gen 5 Viper · 12.6:1', 'Custom MAHLE piston and valve reliefs visible in the Viper block', 'Custom MAHLE piston for a naturally aspirated Viper build.'],
  ['lt4-bore', 'LT4 machining', 'Crosshatch on an LT4 cylinder wall', 'Cylinder bore finish.'],
  ['lt4-assembly', 'LT4 assembly', 'Crankshaft, rods and main caps in the LT4 block', 'A view of the rotating assembly from below.'],
];
const itbs = [
  ['itb-assembly', 'Complete assembly', 'Two banks of black velocity stacks between aluminum fuel rails'],
  ['itb-parts', 'Machined components', 'Intake flanges, runners and throttle bodies on the workbench'],
  ['itb-throttles', 'Individual throttles', 'Throttle plates and linkage on the machined Viper intake'],
  ['itb-stacks', 'Velocity stacks', 'Low view down the curved intake stacks alongside a fuel rail'],
];
const covers = [
  ['cover-gen3', 'Gen 3 Viper valve cover', 'CNC-machined valve cover on the mill with EFItrix lettering and five coil mounting pads'],
  ['cover-coil', 'Coil fitment', 'Ignition coil mounted at the end of the machined valve cover'],
  ['cover-breather', 'Baffled breather', 'Perforated breather plate on top of the Gen 3 Viper valve cover'],
  ['cover-baffle', 'Internal baffle', 'Underside of the cover showing the baffle and its two retaining screws'],
];

export function ShopPhoto({ id, first = false }) {
  const photo = [...cars, ...ports, ...manifolds, ...engines, ...itbs, ...covers].find(item => item[0] === id);
  return <Shot photo={photo} first={first} />;
}

const featured = [
  { id: 'viper-9l', name: 'Gen 5 Dodge Viper', number: '9.0', unit: 'L', note: 'MoTeC M150',
    details: 'EFItrix built this 9.0-liter Viper and calibrated its MoTeC M150 on the hub dyno. The red dyno unit in the photo bolts directly to the rear hub in place of the wheel.' },
  { id: 'c6z-lingenfelter', name: '2008 Corvette Z06', number: '700', unit: 'whp', note: 'On motor alone',
    details: 'This Lingenfelter C6 Z06 made 700 whp on motor alone. Its 200-shot nitrous system uses a separate fuel supply filled with FNOS.' },
  { id: 'f150-whipple', name: '2021 Ford F-150', number: '1,070', unit: 'whp', note: 'Stock engine',
    details: 'A Gen 6 Whipple 3.0-liter supercharger sits under the hood of this regular-cab F-150. The truck made 1,070 whp on the stock engine with the dyno coupled to the rear hubs.' },
];

export function FeaturedBuilds() {
  const photos = featured.map(build => cars.find(photo => photo[0] === build.id));
  return <section className="section work-section" id="our-work" aria-labelledby="work-title">
    <div className="shell">
      <div className="section-heading">
        <div><p className="eyebrow">02 / Our work</p><h2 id="work-title">On the hub dyno</h2></div>
        <a className="text-link" href="/our-work">See all shop work <span aria-hidden="true">→</span></a>
      </div>
      <Viewer photos={photos}>{trigger => <div className="build-grid">{featured.map((build, index) =>
        <article className="build" key={build.id}>
          <div className="build-photo">{trigger(photos[index])}
            <div className="build-reading">{build.number} <small>{build.unit}</small></div>
          </div>
          <h3>{build.name}</h3>
          <p>{build.note}</p>
          <details><summary>Build details <span className="build-context">for the {build.name}</span></summary>
            <p>{build.details}</p>
            <a className="text-link" href={requestLink(0)}>Request hub dyno tuning <span aria-hidden="true">→</span></a>
          </details>
        </article>
      )}</div>}</Viewer>
      <div className="build-more">
        <a href="/our-work#manifolds">Manifold porting</a>
        <a href="/our-work#cylinder-heads">Cylinder head work</a>
        <a href="/our-work#engine-builds">Engine assembly</a>
      </div>
    </div>
  </section>;
}

function Shot({ photo: [id, , alt], full = false, first = false }) {
  const src = '/shop/' + id + '.jpg';
  const [fallback, setFallback] = useState(false);
  // Serve the small shop originals directly instead of scaling them up on the CDN.
  const small = /^(cover-|gen[35]-)/.test(id);
  const resize = !small && !full && !fallback && import.meta.env.PROD;
  const widths = { 'lt4-assembly': [370], 'lt4-bore': [480], 'holley-port': [480],
    'c6z-lingenfelter': [480, 800, 1195], 'holley-finished': [480, 800, 1200, 1512],
    'viper-port': [480], 'viper-hub': [480, 880] }[id] || [480, 800, 1200, 1600];
  return <span className={'shop-shot shot-' + id}>
    <img src={src} alt={alt} loading={first || full ? 'eager' : 'lazy'}
      srcSet={resize ? widths.map(w => '/.netlify/images?url=' + encodeURIComponent(src) + '&w=' + w + '&q=88 ' + w + 'w').join(', ') : undefined}
      sizes={resize ? '(max-width: 750px) 100vw, ' + (first ? '800px' : '520px') : undefined}
      onError={resize ? () => setFallback(true) : undefined} />
  </span>;
}

function Viewer({ photos, children }) {
  const ref = useRef(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const move = by => setIndex(i => (i + by + photos.length) % photos.length);
  const photo = photos[index];
  function trigger(item, first = false) {
    return <button type="button" className="shop-open" aria-label={'Enlarge ' + item[1]}
      onClick={() => { setIndex(photos.indexOf(item)); setOpen(true); ref.current.showModal(); }}>
      <Shot photo={item} first={first} /><span aria-hidden="true">＋</span>
    </button>;
  }
  return <>
    {children(trigger)}
    <dialog className="shop-dialog" ref={ref} aria-label="Photo viewer"
      onClose={() => setOpen(false)} onClick={e => { if (e.target === ref.current) ref.current.close(); }}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') move(-1);
        if (e.key === 'ArrowRight') move(1);
      }}>
      <div className="shop-tools"><span>{index + 1} / {photos.length}</span>
        <button type="button" onClick={() => ref.current.close()}>Close ×</button>
      </div>
      {open && <Shot key={photo[0]} photo={photo} full />}
      <div className="shop-tools">
        <button type="button" aria-label="Previous photo" onClick={() => move(-1)}>←</button>
        <div aria-live="polite"><strong>{photo[1]}</strong>{photo[3] && <small>{photo[3]}</small>}</div>
        <button type="button" aria-label="Next photo" onClick={() => move(1)}>→</button>
      </div>
    </dialog>
  </>;
}

function Grid({ items, trigger, layout }) {
  return <div className={'shop-grid ' + layout}>{items.map(photo =>
    <figure key={photo[0]}>{trigger(photo)}
      <figcaption><h3>{photo[1]}</h3>{photo[3] && <p>{photo[3]}</p>}</figcaption>
    </figure>)}</div>;
}

export function WorkGallery() {
  return <Viewer photos={[...cars, ...manifolds, ...ports, ...engines]}>{trigger => <>
    <div className="shell shop-lead">
      <div><p className="eyebrow">EFItrix / Inside the shop</p><h1>Our work</h1>
        <p>See the cars we tune, the engines we assemble and the work that goes into each intake.</p>
        <a className="text-link" href="/new-products#viper-itb">Gen 3 Viper ITBs &amp; valve covers <span>→</span></a>
      </div>
      <figure>{trigger(cars[0], true)}<figcaption>Special edition Gen 5 Viper</figcaption></figure>
    </div>
    <div className="shell shop-work">
      <nav className="shop-jumps" aria-label="Our work sections">
        <a href="#dyno-cars">Dyno sessions</a>
        <a href="#manifolds">Manifolds</a>
        <a href="#cylinder-heads">Cylinder heads</a>
        <a href="#engine-builds">Engine builds</a>
      </nav>
      <h2 id="dyno-cars">Customer cars &amp; dyno sessions</h2>
      <Grid items={cars.slice(1)} trigger={trigger} layout="shop-cars" />
      <a className="work-inquiry" href={requestLink(0)}>Request hub dyno tuning</a>
      <h2 id="manifolds">Intake manifold porting</h2>
      <Grid items={manifolds} trigger={trigger} layout="shop-manifolds" />
      <a className="work-inquiry" href={emailLink('Intake manifold porting inquiry', 'general', 'Vehicle and engine:\nIntake manifold and throttle body:\nGoals:\n')}>Ask about manifold porting</a>
      <h2 id="cylinder-heads">Viper cylinder head porting</h2>
      <Grid items={ports} trigger={trigger} layout="shop-ports" />
      <a className="work-inquiry" href="/equipment#airflow">How we check airflow on the SF-600</a>
      <h2 id="engine-builds">Engine builds &amp; machining</h2>
      <Grid items={engines} trigger={trigger} layout="shop-engines" />
      <a className="work-inquiry" href={emailLink('Engine build inquiry', 'general', 'Vehicle and engine:\nCurrent parts:\nIntended use and goals:\nTimeline:\n')}>Discuss an engine build</a>
    </div>
  </>}</Viewer>;
}

export function Prototype({ standalone }) {
  return <>
  <section id="viper-itb" className="shop-prototype">
    <Viewer photos={itbs}>{trigger => <>
      <div className="shop-lead">
        <div><p className="eyebrow">In development / 2027</p>
          <h2>Gen 3 Viper individual throttle bodies</h2>
          <p>Ten cylinders, each with its own throttle. Our prototype pairs machined runners with curved velocity stacks and a fuel rail for each bank.</p>
          <p>We plan to test the system in 2027. Availability depends on the results.</p>
          {standalone
            ? <a className="text-link" href="#viper-covers">See the CNC valve covers <span>↓</span></a>
            : <a className="text-link" href="/new-products#viper-itb">View all ITB and valve cover photos <span>→</span></a>}
        </div>
        {trigger(itbs[0], standalone)}
      </div>
      {standalone && <Grid items={itbs.slice(1)} trigger={trigger} layout="shop-details" />}
    </>}</Viewer>
  </section>
  {standalone && <section id="viper-covers" className="shop-prototype">
    <Viewer photos={covers}>{trigger => <>
      <div className="shop-lead">
        <div><p className="eyebrow">In development / Gen 3 Viper</p>
          <h2>CNC valve covers for coil-on-plug ignition</h2>
          <p>We machined five coil mounts into each cover. The photos show how the coil fits, the breather on top and the baffle underneath.</p>
          <p>We plan to test the covers in 2027 before confirming availability.</p>
        </div>
        {trigger(covers[0])}
      </div>
      <Grid items={covers.slice(1)} trigger={trigger} layout="shop-details" />
    </>}</Viewer>
  </section>}
  </>;
}
