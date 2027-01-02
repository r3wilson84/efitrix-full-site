import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './shared.css';
import './home.css';
import './pages.css';
import { normalizePath, titles } from './site.mjs';
import { SiteHeader, SiteFooter } from './SiteLayout.jsx';
import Home, { ProductsSection } from './Home.jsx';
import { VPPage, FuelFactoryPage } from './RaceFuels.jsx';
import RequestTune from './RequestTune.jsx';
import { Services, Equipment, Work, Contact, About, Prep, Waiver, Emissions, NotFound } from './Pages.jsx';

import CustomerAccount from './CustomerAccount.jsx';
import Faq from './Faq.jsx';
import Schedule from './Schedule.jsx';

import {ShopPolicies,Privacy} from './Policies.jsx';

const routes = {
  '/shop-policies': ShopPolicies, '/privacy': Privacy,
  '/admin': React.lazy(()=>import('./PrivateShop.jsx')),
  '/customer-portal': CustomerAccount,
  '/schedule': Schedule, '/faq': Faq,
  '/': Home, '/services': Services, '/equipment': Equipment, '/new-products': ProductsSection,
  '/our-work': Work, '/about': About, '/contact': Contact, '/request-tune': RequestTune,
  '/race-fuels/vp': VPPage, '/fuel-factory': FuelFactoryPage, '/tuning-prep': Prep,
  '/dyno': Waiver, '/emissions': Emissions,
};
const SampleDesk=React.lazy(()=>import('./Admin.jsx'));
const deskDemo=location.search==='?demo=desk' && (import.meta.env.DEV ||
  ['127.0.0.1','localhost','deploy-preview-1--efitrix-recovery-preview.netlify.app'].includes(location.hostname));
const path = normalizePath(location.pathname);
const Page = routes[path] || NotFound;
document.title = (titles[path] || 'Page not found') + ' | EFItrix';

function App() {
  useEffect(() => {
    // Arriving from a different page can precede the first React render.
    const id = location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);
  if (path==='/admin') return <React.Suspense fallback={<p>Loading shop preview…</p>}>{deskDemo?<SampleDesk sample/>:<Page/>}</React.Suspense>;
  return <>
    <div id="site-header-root"><SiteHeader path={path} /></div>
    <main id="main" tabIndex="-1"><Page /></main>
    <SiteFooter />
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
