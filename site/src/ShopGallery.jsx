import React, { useRef, useState } from 'react';
import './shop.css';

const cars = [
  ['viper-special', 'Special edition Gen 5 Viper', 'Black Viper with red pinstripes, a front splitter and a high rear wing', 'Background replaced for this photo.'],
  ['viper-9l', '9.0 L Gen 5 Viper', 'Black Viper connected to the red hub dyno with the hatch raised', 'Built by EFItrix and tuned on the hub dyno with a MoTeC M150.'],
  ['camaro-ls3', '1968 Camaro', 'Burgundy Camaro with the hood up and the dyno coupled to the rear hub', 'LS3-based stroker on the hub dyno. Retouched shop photo.'],
  ['f150-whipple', '2021 Ford F-150', 'White regular-cab F-150 on the hub dyno', '1,070 whp on the stock engine with a Gen 6 Whipple 3.0 L supercharger.'],
  ['viper-hub', 'Gen 5 Viper', 'Gray Viper with a dyno unit in place of the rear wheel', 'A direct connection to the rear hubs lets us test without relying on tire grip.'],
  ['chevy-ss', 'Chevrolet SS', 'Supercharged Chevy SS engine bay with a green drive belt', 'Under the hood of a 1,200 whp Chevy SS.'],
];
const shop = [
  ['viper-port', 'Gen 3 Viper manifold', 'Manifold flange, runners and porting tool on the bench', 'Intake porting in progress.'],
  ['holley-port', 'Holley LS3 manifold', 'Looking inside the ported Holley intake opening', 'A closer look through the throttle body opening.'],
  ['lt4-bore', 'LT4 machining', 'Crosshatch on an LT4 cylinder wall', 'Cylinder bore finish.'],
  ['lt4-assembly', 'LT4 assembly', 'Crankshaft, rods and main caps in the LT4 block', 'A view of the rotating assembly from below.'],
];
const itbs = [
  ['itb-assembly', 'Complete assembly', 'Two banks of black velocity stacks between aluminum fuel rails'],
  ['itb-parts', 'Machined components', 'Intake flanges, runners and throttle bodies on the workbench'],
  ['itb-throttles', 'Individual throttles', 'Throttle plates and linkage on the machined Viper intake'],
  ['itb-stacks', 'Velocity stacks', 'Low view down the curved intake stacks alongside a fuel rail'],
];

function Shot({ photo: [id, , alt], full = false, first = false }) {
  const src = '/shop/' + id + '.jpg';
  const [fallback, setFallback] = useState(false);
  const resize = !full && !fallback && import.meta.env.PROD;
  const widths = { 'lt4-assembly': [370], 'lt4-bore': [480], 'holley-port': [480],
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
  return <Viewer photos={[...cars, ...shop]}>{trigger => <>
    <div className="shell shop-lead">
      <div><p className="eyebrow">EFItrix / Inside the shop</p><h1>Our work</h1>
        <p>See the cars we tune, the engines we assemble and the work that goes into each intake.</p>
        <a className="text-link" href="/new-products#viper-itb">Explore the Gen 3 Viper ITBs <span>→</span></a>
      </div>
      <figure>{trigger(cars[0], true)}<figcaption>Special edition Gen 5 Viper</figcaption></figure>
    </div>
    <div className="shell shop-work">
      <h2>Customer cars &amp; dyno sessions</h2>
      <Grid items={cars.slice(1)} trigger={trigger} layout="shop-cars" />
      <h2>Porting &amp; engine builds</h2>
      <Grid items={shop} trigger={trigger} layout="shop-parts" />
    </div>
  </>}</Viewer>;
}

export function Prototype({ standalone }) {
  return <section id="viper-itb" className="shop-prototype">
    <Viewer photos={itbs}>{trigger => <>
      <div className="shop-lead">
        <div><p className="eyebrow">In development / 2027</p>
          <h2>Gen 3 Viper individual throttle bodies</h2>
          <p>Ten cylinders, each with its own throttle. Our prototype pairs machined runners with curved velocity stacks and a fuel rail for each bank.</p>
          <p>We plan to test the system in 2027. Availability depends on the results.</p>
          {!standalone && <a className="text-link" href="/new-products#viper-itb">View all four photos <span>→</span></a>}
        </div>
        {trigger(itbs[0], standalone)}
      </div>
      {standalone && <Grid items={itbs.slice(1)} trigger={trigger} layout="shop-details" />}
    </>}</Viewer>
  </section>;
}
