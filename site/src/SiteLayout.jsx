import React, { useState } from 'react';

const Arrow = ({ diagonal = false }) => <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d={diagonal ? 'M6 18 18 6M6 6h12v12' : 'M4 12h15m-6-6 6 6-6 6'} /></svg>;

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tuningOpen, setTuningOpen] = useState(false);
  const [fuelsOpen, setFuelsOpen] = useState(false);
  const closeMenu = () => { setMenuOpen(false); setTuningOpen(false); setFuelsOpen(false); };
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <div className="preview-strip"><div className="shell"><span><i /> Website design preview</span><span>Original imagery & project details to follow</span></div></div>
    <header className="site-header">
      <div className="shell header-inner">
        <a href="/" className="brand" aria-label="EFItrix home"><img src="/assets/efitrix-logo.png" alt="EFItrix" width="154" height="84" /><span className="brand-caption">TUNING & AIRFLOW RESEARCH</span></a>
        <button className="menu-button" type="button" aria-expanded={menuOpen} aria-controls="primary-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'}<span aria-hidden="true">{menuOpen ? '−' : '+'}</span></button>
        <nav id="primary-nav" aria-label="Main navigation" className={menuOpen ? 'nav open' : 'nav'}>
          <a href="/" onClick={closeMenu}>Home</a><a href="/services" onClick={closeMenu}>Services</a><a href="/new-products" onClick={closeMenu}>New Products</a><a href="/our-work" onClick={closeMenu}>Our Work</a><a href="/about" onClick={closeMenu}>About</a>
          <div className="tuning-dropdown" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFuelsOpen(false); }} onKeyDown={event => { if (event.key === 'Escape') { setFuelsOpen(false); event.currentTarget.querySelector('button').focus(); } }}><button className="tuning-toggle" type="button" aria-expanded={fuelsOpen} aria-controls="race-fuels-menu" onClick={() => { setFuelsOpen(!fuelsOpen); setTuningOpen(false); }}>RACE FUELS <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 4 4 4 4-4" /></svg></button>{fuelsOpen && <div className="tuning-menu" id="race-fuels-menu"><a href="/fuel-factory" onClick={closeMenu}>Fuel Factory</a><a href="/race-fuels/vp" onClick={closeMenu}>VP</a></div>}</div>
          <a href="/contact" onClick={closeMenu}>Contact</a>
          <div className="tuning-dropdown" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setTuningOpen(false); }} onKeyDown={event => { if (event.key === 'Escape') { setTuningOpen(false); event.currentTarget.querySelector('button').focus(); } }}>
            <button className="tuning-toggle" type="button" aria-expanded={tuningOpen} aria-controls="tuning-menu" onClick={() => setTuningOpen(!tuningOpen)}>Tuning <svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m2 4 4 4 4-4" /></svg></button>
            {tuningOpen && <div className="tuning-menu" id="tuning-menu"><a href="/request-tune" onClick={closeMenu}>Request a Tune</a><a href="/tuning-prep" onClick={closeMenu}>Tuning Prep Checklist</a><a href="/dyno" onClick={closeMenu}>Dyno Waiver</a><a href="/emissions" onClick={closeMenu}>Emissions</a></div>}
          </div>
        </nav>
        <a className="header-cta" href="mailto:ryan@efitrix.com?subject=EFItrix%20Build%20Inquiry">Discuss your build <Arrow diagonal /></a>
      </div>
    </header>
  </>;
}

export function SiteFooter() {
  return (
    <footer className="site-footer"><div className="shell footer-main"><a className="footer-brand" href="/" aria-label="EFItrix home"><img src="/assets/efitrix-logo.png" alt="EFItrix" width="178" height="86" /><small>PROFESSIONAL TUNING & AIRFLOW RESEARCH</small></a><div className="footer-links"><a href="/services">Services</a><a href="/new-products">New Products</a><a href="/equipment">Equipment</a><a href="/tuning-prep">Tuning Prep</a><a href="/contact">Contact</a><a href="https://www.instagram.com/efitrix_tuning" target="_blank" rel="noreferrer">Instagram <Arrow diagonal /></a></div></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} EFItrix. All rights reserved.</span><span>PRECISION / DATA / PERFORMANCE</span></div></footer>
  );
}
