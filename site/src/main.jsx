// Recovered secondary pages remain intact until their original source is found.
// New homepage styles and React runtime load only on the new homepage.
const editableRoutes = ['/', '/new-products', '/race-fuels/vp'];
if (editableRoutes.includes(window.location.pathname)) {
  Promise.all([import('./Home.jsx'), import('./home.css'), import('react'), import('react-dom/client')])
    .then(([{ default: Home }, , React, { createRoot }]) => {
      createRoot(document.getElementById('root')).render(React.createElement(Home));
    });
} else {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/legacy/assets/index-ckrr6pqk.css';
  document.head.appendChild(style);
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a');
    if (!anchor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || anchor.target === '_blank') return;
    const target = new URL(anchor.href);
    if (target.origin === location.origin && editableRoutes.includes(target.pathname)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      location.assign(target.href);
    }
  }, true);
  const recoveredApp = document.createElement('script');
  recoveredApp.type = 'module';
  recoveredApp.src = '/legacy/assets/index-dvgpcs6u.js';
  document.body.appendChild(recoveredApp);
}
