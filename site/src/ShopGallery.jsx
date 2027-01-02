import React, { useRef, useState } from 'react';
import { emailLink, requestLink } from './site.mjs';
import './shop.css';
import './product-showcase.css';

const cars = [
  ['viper-special', 'Special edition Gen 5 Viper', 'Black Viper with red pinstripes, a front splitter and a high rear wing', 'Special edition Gen 5 Viper with a high rear wing and red pinstripes. The background was replaced for this image.'],
  ['c6z-lingenfelter', '2008 Lingenfelter Corvette Z06', 'Black C6 Z06 on the hub dyno with its hood and rear hatch open', '700 whp on motor alone. A dedicated fuel system supplies FNOS for the 200-shot nitrous setup.'],
  ['viper-9l', '9.0 L Gen 5 Viper', 'Black Viper connected to the red hub dyno with the hatch raised', 'Built by EFItrix and tuned on the hub dyno with a MoTeC M150.'],
  ['camaro-ls3', '1968 Camaro', 'Burgundy Camaro with the hood up and the dyno coupled to the rear hub', 'EFItrix built the LS3-based 416 CI street/race engine in this Camaro. Retouched shop photo.'],
  ['f150-whipple', '2021 Ford F-150', 'White regular-cab F-150 on the hub dyno', '1,070 whp on the stock engine with a Gen 6 Whipple 3.0 L supercharger.'],
  ['viper-hub', 'Gen 5 Viper', 'Gray Viper with a dyno unit in place of the rear wheel', 'A direct connection to the rear hubs lets us test without relying on tire grip.'],
  ['chevy-ss', 'Chevrolet SS', 'Supercharged Chevy SS engine bay with a green drive belt', 'Under the hood of a 1,200 whp Chevy SS.'],
];
const dynoProjects = [
  ['havik-viper-9l', 'Twin-turbo Gen 5 Viper', 'Black Viper with red stripes and a hub dyno coupled to the rear axle', 'Havik Performance built the car. EFItrix built the 9.0-liter V10 and tuned the twin-turbo combination.', '1,500'],
  ['ctsv-e85', 'Cadillac CTS-V coupe', 'Black CTS-V coupe on the hub dyno with the hood open', 'This second-generation CTS-V put down 850 whp on E85 with the factory bottom end.', '850'],
  ['s550-turbo', 'Single-turbo Mustang', 'Black S550 Mustang on the hub dyno with its hood raised', 'One turbo, four figures at the wheels. We tuned this S550 on the factory ECU.', '1,000'],
];
const dynoScenes = [
  ['square-body', 'LS-swapped square body', 'Black lifted Chevy pickup with its rear wheel removed for hub dyno testing', 'An LQ4 with a TorqStorm supercharger under the hood.'],
  ['gen4-nitrous', 'Gen 4 Viper', 'Orange Viper with silver stripes on the hub dyno', 'A high-compression V10 with a 300-shot nitrous setup. This combination made 1,100 whp.'],
  ['gen2-twins', 'Twin-turbo Gen 2 Viper', 'Black Gen 2 Viper with the front bodywork off and the rear hub connected to the dyno', 'With the nose off, you can see the turbo hardware tucked ahead of the front wheel.'],
];
const shopScenes = [
  ['gt500', 'Shelby GT500', 'White Shelby GT500 with black stripes and a red dyno unit connected at the rear'],
  ['two-snakes', 'Outside EFItrix', 'White Shelby GT500 and Dodge Viper parked beside the shop in Germansville'],
  ['gen2-silver', 'Gen 2 Viper', 'Silver Viper with blue stripes coupled to the hub dyno'],
  ['gen3-motec', 'Gen 3 Viper', 'Red Gen 3 Viper roadster on the hub dyno with the top down'],
  ['monte-carlo', 'LS3 Monte Carlo', 'Black Monte Carlo with the hood raised and the rear hub connected to the dyno'],
  ['blue-gen2', 'Gen 2 Viper on the hub dyno', 'Blue Dodge Viper with black stripes and a red dyno unit bolted to the rear hub'],
  ['gen2-turbo', 'Twin-turbo Gen 2 Viper', 'Five piston crowns and their valve reliefs in one bank of a twin-turbo Viper V10'],
];
const manifolds = [
  ['viper-port', 'Gen 3 Viper manifold', 'Manifold flange, runners and porting tool on the bench', 'The runner openings at the cylinder head flange, partway through porting.'],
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
  ['gen2-supercharged', 'Supercharged Gen 2 Viper', 'Five pistons visible in one bank of a Gen 2 Viper short block on the engine stand', 'A look at the piston crowns and valve reliefs before the heads go on.'],
  ['gen5-mahle', 'Gen 5 Viper · 12.6:1', 'Custom MAHLE piston and valve reliefs visible in the Viper block', 'Custom MAHLE piston for a naturally aspirated Viper build.'],
  ['lt4-bore', 'LT4 machining', 'Crosshatch on an LT4 cylinder wall', 'The crosshatch left by honing is visible all the way down the bore.'],
  ['lt4-assembly', 'LT4 assembly', 'Crankshaft, rods and main caps in the LT4 block', 'With the oil pan off, you can see the crankshaft, connecting rods and main caps.'],
];
const benchPhotos = [
  ['ls3-deck', 'Turbo LS3 · Piston crowns', 'Four silver pistons at different heights in the LS3 block'],
  ['ls3-bottom', 'Turbo LS3 · Rotating assembly', 'Crankshaft counterweights and connecting rods between the main caps'],
  ['sbc-bank', 'Small-block Chevy · Deck', 'Angled view of a high-compression small-block Chevy with one cylinder head off'],
  ['sbc-detail', 'Small-block Chevy · Piston detail', 'Raised piston crown and machined valve reliefs seen along the deck'],
  ['viper-tt-piston', 'Twin-turbo Viper · Piston detail', 'Dished crowns and curved valve reliefs in the V10 block'],
  ['viper-tt-bank', 'Twin-turbo Viper · Cylinder bank', 'Full bank of five cylinders viewed from above'],
  ['na-viper-bottom', 'Naturally aspirated Viper · Bottom end', 'Exposed V10 crankshaft and connecting rods between the main caps'],
  ['na-viper-deck', 'Naturally aspirated Viper · Deck', 'Five bores in a Viper block with a piston at the top of the far cylinder'],
];
const benchProjects = [
  { label: 'Turbo LS3', title: 'Above and below the crank',
    copy: 'The four pistons sit at different heights. Look underneath and you can follow the connecting rods down to the offset journals on the crankshaft.' },
  { label: 'Small-block Chevy', title: 'High-compression small-block',
    copy: 'Look along the deck at the piston nearest the top of its stroke. You can see how the dome rises above the flat edge of the crown, with two pockets cut for the valves.' },
  { label: 'Twin-turbo Viper', title: 'A closer look at the dish',
    copy: 'The shallow bowl in the center of each piston is easiest to see from the end of the block. From above, you can pick out the curved reliefs along its edge.' },
  { label: 'N/A Viper', title: 'Forged internals for a V10',
    copy: 'Two views of naturally aspirated Viper builds. From below you can see the main caps spanning the crankshaft. From the deck you can see all five cylinders on one side.' },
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
  const photo = [...cars, ...dynoProjects, ...dynoScenes, ...shopScenes, ...ports, ...manifolds, ...engines, ...itbs, ...covers].find(item => item[0] === id);
  return <Shot photo={photo} first={first} />;
}

const featured = [
  { id: 'viper-9l', name: 'Gen 5 Dodge Viper', number: '9.0', unit: 'L', note: 'MoTeC M150',
    details: 'EFItrix built this 9.0-liter Viper and calibrated its MoTeC M150 on the hub dyno. The standalone ECU handles fuel and ignition for all ten cylinders.' },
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

function Shot({ photo: [id, , alt], full = false, first = false, sizes }) {
  const src = '/shop/' + id + '.jpg';
  const [fallback, setFallback] = useState(false);
  // Serve the small shop originals directly instead of scaling them up on the CDN.
  const small = /^(cover-|gen[35]-)/.test(id) || ['two-snakes', 'gen2-silver', 'monte-carlo', 'gt500'].includes(id)
    || [...dynoProjects, ...dynoScenes, ...benchPhotos].some(item => item[0] === id);
  const resize = !small && !full && !fallback && import.meta.env.PROD;
  const widths = { 'lt4-assembly': [370], 'lt4-bore': [480], 'holley-port': [480],
    'blue-gen2': [480, 800, 1199], 'gen2-supercharged': [480, 800, 987],
    'c6z-lingenfelter': [480, 800, 1195], 'holley-finished': [480, 800, 1200, 1512],
    'viper-port': [480], 'viper-hub': [480, 880] }[id] || [480, 800, 1200, 1600];
  return <span className={'shop-shot shot-' + id}>
    <img src={src} alt={alt} loading={first || full ? 'eager' : 'lazy'}
      srcSet={resize ? widths.map(w => '/.netlify/images?url=' + encodeURIComponent(src) + '&w=' + w + '&q=88 ' + w + 'w').join(', ') : undefined}
      sizes={resize ? sizes || ('(max-width: 750px) 100vw, ' + (first ? '800px' : '520px')) : undefined}
      onError={resize ? () => setFallback(true) : undefined} />
  </span>;
}

function Viewer({ photos, children }) {
  const ref = useRef(null);
  const touch = useRef(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const move = by => setIndex(i => (i + by + photos.length) % photos.length);
  const photo = photos[index];
  function trigger(item, first = false, sizes) {
    return <button type="button" className="shop-open" aria-label={'Enlarge ' + item[1]}
      onClick={() => { setIndex(photos.indexOf(item)); setOpen(true); ref.current.showModal(); }}>
      <Shot photo={item} first={first} sizes={sizes} /><span aria-hidden="true">＋</span>
    </button>;
  }
  return <>
    {children(trigger)}
    <dialog className="shop-dialog" ref={ref} aria-label="Photo viewer"
      onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
      onTouchEnd={event => {
        const start = touch.current;
        touch.current = null;
        if (!start || event.touches.length) return;
        const end = event.changedTouches[0];
        const dx = end.clientX - start.clientX;
        if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(end.clientY - start.clientY)) move(dx < 0 ? 1 : -1);
      }}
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

const highlights = [cars[0], cars[1], cars[4], cars[3]];
const sections = [
  { id: 'dyno-cars', title: 'Hub dyno', path: 'M3 14V9l4-5h10l4 5v5M2 10h20v7h-2v2h-3v-2H7v2H4v-2H2zM5 13h3m8 0h3' },
  { id: 'manifolds', title: 'Manifolds', path: 'M3 5h18v5H3zM5 10v7m5-7v7m4-7v7m5-7v7M3 17h18v3H3zM7 3v2m10-2v2' },
  { id: 'cylinder-heads', title: 'Cylinder heads', path: 'M2 6h20v13H2zM4 9h1m14 0h1M4 16h1m14 0h1M11 12.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m7 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0' },
  { id: 'engine-builds', title: 'Engine builds', path: 'M3 3h14v9H3zM3 6h14M3 9h14m-7 3 5 5m-1-5 4 3m3 3a3 3 0 1 1-6 0 3 3 0 1 1 6 0' },
];

function WorkLead({ trigger }) {
  const [active, select] = useState(0);
  const photo = highlights[active];
  return <>
    <section className="work-lead" aria-label="Shop highlights">
      <div className="shell work-stage">
        <div className="work-backdrop" key={photo[0]}>
          {trigger(photo, true, '(max-width: 760px) 100vw, (max-width: 1500px) 74vw, 1120px')}
        </div>
        <div className="work-intro">
          <p className="work-label">Inside EFItrix</p>
          <h1>Our <em>work</em></h1>
          <p>See the cars on our hub dyno, compare intake ports before and after machining, and look inside our engine builds.</p>
        </div>
        <div className="work-film" role="group" aria-label="Choose a featured photo">
          {highlights.map((item, i) => <button key={item[0]} type="button"
            aria-label={'Show ' + item[1]} aria-pressed={i === active} onClick={() => select(i)}>
            <Shot photo={item} sizes="90px" first />
          </button>)}
        </div>
        <div className="work-credit" aria-live="polite" aria-atomic="true">
          <span>0{active + 1} <i>/</i> 0{highlights.length}</span>{photo[1]}
        </div>
      </div>
    </section>
    <nav className="work-nav" aria-label="Our work sections">
      <div className="shell">{sections.map(({id, title, path}) =>
        <a key={id} href={'#' + id}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>
          {title}<span aria-hidden="true">↓</span>
        </a>)}</div>
    </nav>
  </>;
}

function ProjectHeading({ id, number, title, children }) {
  return <div className="project-heading" id={id}>
    <h2><span aria-hidden="true">{number}</span>{title}</h2>
    <p>{children}</p>
  </div>;
}

function AssemblyBench({ trigger }) {
  const [active, select] = useState(0);
  const project = benchProjects[active];
  const [portrait, detail] = benchPhotos.slice(active * 2, active * 2 + 2);
  return <section className="assembly-bench" aria-labelledby="bench-heading">
    <p id="bench-heading" className="work-label">On the engine stand</p>
    <div className="bench-picker" role="group" aria-label="Choose an engine build">
      {benchProjects.map((item, i) => <button type="button" key={item.label} aria-pressed={active === i}
        aria-controls="bench-detail" onClick={() => select(i)}>{item.label}</button>)}
    </div>
    <div id="bench-detail" className="bench-detail" aria-live="polite">
      {trigger(portrait)}
      <div><h3>{project.title}</h3><p>{project.copy}</p></div>
      {trigger(detail)}
    </div>
  </section>;
}

export function WorkGallery() {
  const otherCars = [dynoScenes[0], dynoScenes[1], cars[6], cars[3], dynoScenes[2], cars[5]];
  const photos = [...new Set([...highlights, ...dynoProjects, ...otherCars, manifolds[1], manifolds[2], manifolds[0], ...ports, ...engines, ...benchPhotos])];
  return <Viewer photos={photos}>{trigger => <div className="work-gallery">
    <WorkLead trigger={trigger} />
    <div className="shell shop-work">
      <ProjectHeading id="dyno-cars" number="01" title="On the hub dyno">
        We bolt the dyno directly to the hubs. That takes tire grip out of the equation when we compare one pull to the next.
      </ProjectHeading>
      <div className="project-grid">{dynoProjects.map(photo =>
        <article key={photo[0]}>
          <div className="work-result">
            {trigger(photo)}
            <p>{photo[4]} <span>whp</span></p>
          </div>
          <h3>{photo[1]}</h3><p>{photo[3]}</p>
        </article>
      )}</div>
      <div className="work-subhead"><h3>More from the dyno bay</h3>
        <a className="work-inquiry" href={requestLink(0)}>Request hub dyno tuning</a>
      </div>
      <Grid items={otherCars} trigger={trigger} layout="shop-cars" />
      <ProjectHeading id="manifolds" number="02" title="Intake manifolds">
        Look along the lower edge of the throttle body opening. On the finished Holley LS3 intake, the rough casting gives way to a smooth transition into the plenum.
      </ProjectHeading>
      <div className="holley-pair">{manifolds.slice(1).map((photo, i) =>
        <figure key={photo[0]}>
          {trigger(photo, false, '(max-width: 650px) 100vw, 610px')}
          <figcaption>{i ? 'Finished' : 'In progress'}</figcaption>
        </figure>
      )}</div>
      <div className="manifold-detail">
        {trigger(manifolds[0])}
        <div><p className="work-label">Gen 3 Viper</p><h3>Matching the runners to the heads</h3>
        <p>At the other end of the manifold, each runner meets an intake port. The two center openings show where we’ve started shaping the transition at the flange.</p>
        <a className="work-inquiry" href={emailLink('Intake manifold porting inquiry', 'general', 'Vehicle and engine:\nIntake manifold and throttle body:\nGoals:\n')}>Ask about manifold porting</a></div>
      </div>
      <ProjectHeading id="cylinder-heads" number="03" title="Viper cylinder heads">
        Compare the intake and exhaust ports on a Gen 3 head, then follow the contours around the valve guides on a Gen 5.
      </ProjectHeading>
      <Grid items={ports} trigger={trigger} layout="shop-ports" />
      <a className="work-inquiry" href="/equipment#airflow">How we check airflow on the SF-600</a>
      <ProjectHeading id="engine-builds" number="04" title="Engine builds">
        See the details that disappear once the heads and oil pan go on.
      </ProjectHeading>
      <div className="short-block">
        {trigger(engines[0], false, '(max-width: 650px) 100vw, 630px')}
        <div>
          <p className="work-label">Supercharged Gen 2 Viper</p>
          <h3>One bank of a V10</h3>
          <p>Look at the pair of crescent-shaped cuts in each piston. Those valve reliefs give the intake and exhaust valves room as the piston approaches the top of its stroke.</p>
          <a className="work-inquiry" href="/services#build">Plan an engine build</a>
        </div>
      </div>
      <Grid items={engines.slice(1)} trigger={trigger} layout="shop-engines" />
      <AssemblyBench trigger={trigger} />
      <div className="work-links">
        <a className="work-inquiry" href={emailLink('Engine build inquiry', 'general', 'Vehicle and engine:\nCurrent parts:\nIntended use and goals:\nTimeline:\n')}>Ask about an engine build</a>
        <a className="work-inquiry" href="/new-products#viper-itb">In development · Gen 3 Viper ITBs &amp; valve covers</a>
      </div>
    </div>
  </div>}</Viewer>;
}

export function Prototype() {
  return <section id="viper-itb" className="shop-prototype">
    <Viewer photos={itbs}>{trigger =>
      <div className="shop-lead">
        <div><p className="eyebrow">In development / 2027</p>
          <h2>Gen 3 Viper individual throttle bodies</h2>
          <p>Ten cylinders, each with its own throttle. Our prototype pairs machined runners with curved velocity stacks and a fuel rail for each bank.</p>
          <p>We plan to test the system in 2027. Availability depends on the results.</p>
          <a className="text-link" href="/new-products">Explore the ITBs, valve covers and dry sump <span>→</span></a>
        </div>
        {trigger(itbs[0])}
      </div>}
    </Viewer>
  </section>;
}

function Notify({ product }) {
  const message = 'Hi EFItrix,\n\nPlease send me an availability update for the ' + product + '.\n\nVehicle and engine (optional):\n';
  return <div className="parts-notify">
    <a className="button primary" href={emailLink('Availability request — ' + product, 'general', message)}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>
      </svg>
      Notify me when available
    </a>
    <small>Send the prefilled email to request an update.</small>
  </div>;
}

function ProductGallery({ id, number, title, photos, details, children }) {
  const [index, select] = useState(0);
  const current = photos[index];
  return <section className="parts-feature" id={id} aria-labelledby={id+'-name'}>
    <div className="shell parts-layout">
      <div className="parts-info">
        <p className="parts-kicker">{number} / Gen 3 Viper</p>
        <h2 id={id+'-name'}>{title}</h2>
        <p>{children}</p>
      </div>
      <div className="parts-images">
        <Viewer photos={photos}>{trigger => <div key={current[0]} className="parts-main">
          {trigger(current, false, '(max-width: 860px) 100vw, 670px')}
        </div>}</Viewer>
        <div className="parts-shots" role="group" aria-label={title + ' photos'}>
          {photos.map((photo, i) =>
            <button type="button" key={photo[0]} aria-label={'Show ' + photo[1]}
              aria-pressed={index === i} onClick={() => select(i)}>
              <Shot photo={photo} sizes="155px" />
            </button>)}
        </div>
        <div className="parts-caption" aria-live="polite" aria-atomic="true">
          <span>0{index + 1} / 04</span>
          <div><strong>{current[1]}</strong><p>{details[index]}</p></div>
        </div>
      </div>
      <Notify product={'Gen 3 Viper ' + title.toLowerCase()} />
    </div>
  </section>;
}

const oilOptions = [
  { stages:6, name:'Naturally aspirated' },
  { stages:7, name:'Turbocharged' },
];

function StageDisplay({ stages, name }) {
  return <div className="parts-dial" aria-live="polite" aria-atomic="true">
    <svg viewBox="0 0 360 320" aria-hidden="true" fill="none">
      <circle cx="180" cy="177" r="157" stroke="#383e42" strokeDasharray="2 5"/>
      {Array.from({length:71}, (_, i) => <path key={i} d={i%10 ? 'M180 28v6' : 'M180 23v11'}
        transform={'rotate(' + (-140 + i*4) + ' 180 177)'} stroke={i%10 ? '#626b70' : '#f6f7f7'} strokeWidth="1.5" />)}
      {Array.from({length:7}, (_, i) => <circle key={i} cx="180" cy="177" r="127" pathLength="360"
        stroke={i < stages ? 'var(--orange)' : '#3a4246'} strokeWidth="14" strokeDasharray="37 323"
        transform={'rotate(' + (131.5 + 40*i) + ' 180 177)'} />)}
      <circle cx="180" cy="177" r="111" stroke="#454a4d"/>
      <path d="M166 72h28l-14 8Z" fill="#d5dadd"/>
    </svg>
    <strong>{stages}<small> stages</small></strong>
    <span>{name}</span>
  </div>;
}

function DrySump() {
  const [choice, setChoice] = useState(oilOptions[0]);
  return <section className="parts-feature" id="dry-sump" aria-labelledby="sump-name">
    <div className="shell parts-layout">
      <div className="parts-info">
        <p className="parts-kicker">03 / Lubrication</p>
        <h2 id="sump-name">Dry sump oil system</h2>
        <p>We’re developing two configurations. The naturally aspirated setup uses six stages. The turbo version uses seven.</p>
        <div className="parts-choices" role="group" aria-label="Choose your engine setup">
          {oilOptions.map(option => <button type="button" key={option.stages}
            aria-pressed={option === choice} onClick={() => setChoice(option)}>
            {option.name}<span>{option.stages} stages</span>
          </button>)}
        </div>
      </div>
      <StageDisplay {...choice} />
      <Notify product={choice.stages + '-stage dry sump oil system (' + choice.name.toLowerCase() + ')'} />
    </div>
  </section>;
}

export function ProductShowcase({ children }) {
  return <div className="parts-page" id="new-products">
    <header className="parts-hero">
      <div className="shell">
        <div className="parts-art"><Shot photo={itbs[2]} first sizes="(max-width: 700px) 100vw, 80vw"/></div>
        <div className="parts-head">
          <p className="work-label">EFItrix development</p>
          <h1>New <em>products</em></h1>
          <p>Individual throttles, billet valve covers and dry sump systems for naturally aspirated and turbocharged Gen 3 Vipers.</p>
          <div className="parts-status"><i aria-hidden="true"/>Testing planned for 2027</div>
          <small>Availability depends on test results.</small>
        </div>
      </div>
    </header>
    <nav className="parts-nav" aria-label="New products">
      <div className="shell">
        <a href="#viper-itb"><span>01</span>Individual throttle bodies<b aria-hidden="true">↓</b></a>
        <a href="#viper-covers"><span>02</span>Billet valve covers<b aria-hidden="true">↓</b></a>
        <a href="#dry-sump"><span>03</span>Dry sump oil system<b aria-hidden="true">↓</b></a>
      </div>
    </nav>
    <ProductGallery id="viper-itb" number="01" title="Individual throttle bodies" photos={itbs}
      details={[
        'Two banks of five velocity stacks sit between the fuel rails.',
        'The runners, flanges and individual throttle bodies laid out before assembly.',
        'A close look at the throttle plates and linkage with two stacks in place.',
        'The curved entry of each stack leads into its own throttle body.',
      ]}>
      Our Gen 3 Viper intake gives each of the V10’s cylinders its own throttle plate, machined runner and curved velocity stack. A separate fuel rail feeds each bank.
    </ProductGallery>
    <ProductGallery id="viper-covers" number="02" title="Billet valve covers" photos={covers}
      details={[
        'Five coil mounting pads run along the top of the CNC-machined cover.',
        'An ignition coil mounted directly to the end pad.',
        'The perforated breather plate sits in a machined recess.',
        'The underside shows how the baffle attaches inside the cover.',
      ]}>
      We machined five coil mounts into each Gen 3 Viper cover for coil-on-plug ignition. A recessed breather plate sits above an internal baffle.
    </ProductGallery>
    <DrySump />
    <section className="shell parts-support">
      <p className="parts-kicker">Additional services</p>
      <h2>Parts &amp; build support</h2>
      {children}
    </section>
  </div>;
}
