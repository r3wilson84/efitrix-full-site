import React, { useRef, useState } from 'react';
import { emailLink, requestLink } from './site.mjs';
import './shop.css';

const cars = [
  ['viper-special', 'Special edition Gen 5 Viper', 'Black Viper with red pinstripes, a front splitter and a high rear wing', 'Special edition Gen 5 Viper with a high rear wing and red pinstripes. The background was replaced for this image.'],
  ['c6z-lingenfelter', '2008 Lingenfelter Corvette Z06', 'Black C6 Z06 on the hub dyno with its hood and rear hatch open', '700 whp on motor alone. A dedicated fuel system supplies FNOS for the 200-shot nitrous setup.'],
  ['viper-9l', '9.0 L Gen 5 Viper', 'Black Viper connected to the red hub dyno with the hatch raised', 'Built by EFItrix and tuned on the hub dyno with a MoTeC M150.'],
  ['camaro-ls3', '1968 Camaro', 'Burgundy Camaro with the hood up and the dyno coupled to the rear hub', 'LS3-based stroker on the hub dyno. Retouched shop photo.'],
  ['f150-whipple', '2021 Ford F-150', 'White regular-cab F-150 on the hub dyno', '1,070 whp on the stock engine with a Gen 6 Whipple 3.0 L supercharger.'],
  ['viper-hub', 'Gen 5 Viper', 'Gray Viper with a dyno unit in place of the rear wheel', 'A direct connection to the rear hubs lets us test without relying on tire grip.'],
  ['chevy-ss', 'Chevrolet SS', 'Supercharged Chevy SS engine bay with a green drive belt', 'Under the hood of a 1,200 whp Chevy SS.'],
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
  ['gen5-mahle', 'Gen 5 Viper · 12.6:1', 'Custom MAHLE piston and valve reliefs visible in the Viper block', 'Custom MAHLE piston for a naturally aspirated Viper build.'],
  ['lt4-bore', 'LT4 machining', 'Crosshatch on an LT4 cylinder wall', 'The crosshatch left by honing is visible all the way down the bore.'],
  ['lt4-assembly', 'LT4 assembly', 'Crankshaft, rods and main caps in the LT4 block', 'With the oil pan off, you can see the crankshaft, connecting rods and main caps.'],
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
  const small = /^(cover-|gen[35]-)/.test(id);
  const resize = !small && !full && !fallback && import.meta.env.PROD;
  const widths = { 'lt4-assembly': [370], 'lt4-bore': [480], 'holley-port': [480],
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
          <p>From a 9.0-liter Viper on the hub dyno to the final pass inside an LS3 intake, take a closer look at what we do in the shop.</p>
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

export function WorkGallery() {
  const projects = featured.map(build => cars.find(photo => photo[0] === build.id));
  const otherCars = cars.slice(1).filter(car => !projects.includes(car));
  const photos = [cars[0], ...projects, ...otherCars, manifolds[1], manifolds[2], manifolds[0], ...ports, ...engines];
  return <Viewer photos={photos}>{trigger => <div className="work-gallery">
    <WorkLead trigger={trigger} />
    <div className="shell shop-work">
      <ProjectHeading id="dyno-cars" number="01" title="On the hub dyno">
        We bolt the dyno directly to the hubs. That takes tire grip out of the equation when we compare one pull to the next.
      </ProjectHeading>
      <div className="project-grid">{featured.map((build, i) =>
        <article key={build.id}>
          <div className="work-result">
            {trigger(projects[i])}
            <p>{build.number} <span>{build.unit}</span></p>
          </div>
          <h3>{build.name}</h3><p>{build.details}</p>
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
        The valve reliefs in a custom Viper piston, the crosshatch in an LT4 bore and a look up at the rotating assembly before the oil pan goes on.
      </ProjectHeading>
      <Grid items={engines} trigger={trigger} layout="shop-engines" />
      <div className="work-links">
        <a className="work-inquiry" href={emailLink('Engine build inquiry', 'general', 'Vehicle and engine:\nCurrent parts:\nIntended use and goals:\nTimeline:\n')}>Ask about an engine build</a>
        <a className="work-inquiry" href="/new-products#viper-itb">In development · Gen 3 Viper ITBs &amp; valve covers</a>
      </div>
    </div>
  </div>}</Viewer>;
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
