import React from 'react';
import { createRoot } from 'react-dom/client';
import { SiteHeader, SiteFooter } from './SiteLayout.jsx';
import FuelSupport from './FuelSupport.jsx';
import './shared.css';

// One shared layout surrounds both editable pages and recovered page content.
createRoot(document.getElementById('site-header-root')).render(React.createElement(SiteHeader));
createRoot(document.getElementById('site-footer-root')).render(React.createElement(SiteFooter));
const editableRoutes = ['/', '/new-products', '/race-fuels/vp', '/request-tune', '/request-tune/'];
if (window.location.pathname.replace(/\/$/, '') === '/request-tune') {
  import('./RequestTune.jsx').then(({ default: RequestTune }) => {
    createRoot(document.getElementById('root')).render(React.createElement(RequestTune));
  });
} else if (editableRoutes.includes(window.location.pathname)) {
  Promise.all([import('./Home.jsx'), import('./home.css')])
    .then(([{ default: Home }]) => {
      createRoot(document.getElementById('root')).render(React.createElement(Home));
    });
} else {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/legacy/assets/index-ckrr6pqk.css';
  document.head.prepend(style);
  document.getElementById('root').classList.add('recovered-content');
  document.getElementById('root').setAttribute('role', 'main');
  document.getElementById('root').id = 'main';
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a');
    if (!anchor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || anchor.target === '_blank') return;
    const target = new URL(anchor.href);
    if (target.origin === location.origin && (editableRoutes.includes(target.pathname) || target.pathname !== location.pathname)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      location.assign(target.href);
    }
  }, true);
  // The archived app still expects its original root ID. Give its main landmark
  // a child mounting node rather than changing the recovered app's page code.
  const recoveredMain = document.getElementById('main');
  const recoveredRoot = document.createElement('div');
  recoveredRoot.id = 'root';
  recoveredMain.appendChild(recoveredRoot);
  if (window.location.pathname === '/fuel-factory') {
    const supportRoot = document.createElement('div');
    recoveredMain.appendChild(supportRoot);
    createRoot(supportRoot).render(React.createElement(FuelSupport, { brand: 'Fuel Factory' }));
    if (window.location.hash === '#fuel-support') {
      const observer = new MutationObserver(() => {
        if (!recoveredRoot.childElementCount) return;
        observer.disconnect();
        requestAnimationFrame(() => document.getElementById('fuel-support')?.scrollIntoView({ block: 'start' }));
      });
      observer.observe(recoveredRoot, { childList: true });
    }
  }
  const recoveredApp = document.createElement('script');
  recoveredApp.type = 'module';
  recoveredApp.src = '/legacy/assets/index-dvgpcs6u.js';
  document.body.appendChild(recoveredApp);
}
