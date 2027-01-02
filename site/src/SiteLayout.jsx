import React, { useEffect, useRef, useState } from 'react';
import { quoteLink } from './site.mjs';
import Photo from './Photo.jsx';

const nav = [
  ['Home', '/'], ['Services', '/services'], ['New Products', '/new-products'],
  ['Equipment', '/equipment'], ['Our Work', '/our-work'], ['About', '/about'],
  ['RACE FUELS', [['Fuel Factory', '/fuel-factory'], ['VP', '/race-fuels/vp']]],
  ['Contact', '/contact'],
  ['Tuning', [['Request a Tune', '/request-tune'], ['Schedule an Appointment', '/schedule'], ['Tuning Prep Checklist', '/tuning-prep'],
    ['Dyno Waiver', '/dyno'], ['Emissions', '/emissions'], ['Shop FAQ', '/faq']]],
];
const logo = '/assets/efitrix-logo.png';

export function SiteHeader({ path }) {
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(null);
  const header = useRef(null);
  const mobile = useRef(null);
  function closeAll() { setMenu(false); setOpen(null); }
  useEffect(() => {
    function outside(event) { if (!header.current.contains(event.target)) closeAll(); }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    const large = matchMedia('(min-width: 1051px)');
    large.addEventListener('change', closeAll);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      large.removeEventListener('change', closeAll);
    };
  }, []);
  function escape(event) {
    if (event.key !== 'Escape') return;
    if (open) {
      header.current.querySelector('.tuning-toggle[aria-expanded="true"]')?.focus();
      setOpen(null);
    } else if (menu) {
      closeAll();
      mobile.current.focus();
    }
  }
  const link = ([label, href]) => <a key={href} href={href} onClick={closeAll}
    aria-current={path === href ? 'page' : undefined}>{label}</a>;
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="preview-strip"><div className="shell"><span><i /> Website design preview</span><span className="strip-town">EFItrix / Germansville, PA</span>
      <a className="strip-account" href="/customer-portal" aria-current={path==='/customer-portal'?'page':undefined}>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>Customer Portal
      </a></div></div>
    <header className="site-header" ref={header} onKeyDown={escape} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeAll();
    }}>
      <div className="shell header-inner">
        <a href="/" className="brand" aria-label="EFItrix home"><Photo src={logo} logo sizes="150px" /></a>
        <button className="menu-button" ref={mobile} type="button" aria-expanded={menu} aria-controls="primary-nav"
          onClick={() => { setMenu(!menu); setOpen(null); }}>{menu ? 'Close' : 'Menu'}<span aria-hidden="true">{menu ? '−' : '+'}</span></button>
        <nav id="primary-nav" aria-label="Main navigation" className={menu ? 'nav open' : 'nav'}>
          {nav.map(([label, target]) => {
            if (typeof target === 'string') return link([label, target]);
            const id = label.toLowerCase().replace(' ', '-') + '-menu';
            const expanded = open === id;
            return <div key={id} className="tuning-dropdown"
              onBlur={event => {
                // Closing on pointer focus shifts the next mobile item before its click lands.
                if (expanded && !mobile.current?.offsetWidth && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(null);
              }}>
              <button className="tuning-toggle" type="button" aria-expanded={expanded} aria-controls={id}
                data-active={target.some(([, href]) => href === path)} onClick={() => setOpen(expanded ? null : id)}>
                {label} <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 4 4 4 4-4" /></svg>
              </button>
              <div className="tuning-menu" id={id} hidden={!expanded}>{target.map(link)}</div>
            </div>;
          })}
        </nav>
        <a className="header-cta" href="/request-tune">Request a tune <span aria-hidden="true">↗</span></a>
      </div>
    </header>
  </>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="shell footer-main">
      <div className="foot-identity">
        <a className="footer-brand" href="/" aria-label="EFItrix home"><Photo src={logo} logo sizes="178px" lazy /></a>
        <p>Germansville, Pennsylvania</p>
        <a className="foot-phone" href="tel:+14846331483">484-633-1483</a>
        <a href="https://www.instagram.com/efitrix_tuning" target="_blank" rel="noreferrer">Instagram <span aria-hidden="true">↗</span></a>
      </div>
      <nav aria-label="Explore the shop">
        <h2>Explore</h2>
        <a href="/services">Services</a><a href="/our-work">Our Work</a><a href="/equipment">Equipment</a>
        <a href="/new-products">New Products</a><a href="/about">About EFItrix</a>
      </nav>
      <nav aria-label="Plan an appointment">
        <h2>Appointments</h2>
        <a href="/request-tune">Request a Tune</a><a href={quoteLink()}>Request a Quote</a><a href="/schedule">Schedule a Visit</a>
        <a href="/customer-portal">Customer Portal</a><a href="/contact">Contact</a>
      </nav>
      <nav aria-label="Shop resources">
        <h2>Resources</h2>
        <a href="/tuning-prep">Tuning Prep</a><a href="/dyno">Dyno Waiver</a><a href="/emissions">Emissions</a>
        <a href="/faq">Shop FAQ</a><a href="/contact#fuels" onClick={()=>{
          const panel=document.querySelector('.reach details#fuels');
          if(panel) panel.open=true;
        }}>Race Fuel Availability</a>
      </nav>
    </div>
    <div className="shell footer-bottom"><span>© {new Date().getFullYear()} EFItrix. All rights reserved.</span><nav className="policy-links" aria-label="Policies"><a href="/shop-policies">Shop Policies</a><a href="/privacy">Privacy Policy</a></nav><span>PRECISION / DATA / PERFORMANCE</span></div>
  </footer>;
}
