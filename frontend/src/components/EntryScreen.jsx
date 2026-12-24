import React from 'react';
import BattleScene from './BattleScene';
import { AREA_LINKS, HOME_HEADING, MAIN_LINKS } from '../utils/site';

// The first screen. scripts/prerender-pages.js also writes it into the static homepage, so it shows
// before the app has loaded. It must look the same on both sides.
const EntryScreen = ({ progress = 0, ready = false, entering = false, onEnter }) => (
  <section className="stage-section active" id="stage-boot" style={{ zIndex: 5 }}>
    <BattleScene />
    <div 
      className="boot-click-overlay" 
      onClick={onEnter}
      style={{ 
        opacity: 1, 
        cursor: ready ? 'pointer' : 'default', 
        pointerEvents: 'auto',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100%'
      }}
    >
      <div className="boot-manifesto-container" style={{ textAlign: 'center' }}>
        <div className="boot-logo-wrapper">
          <img 
            src="/assets/vardhate-logo-entry.webp"
            alt="VARDHATE Logo" 
            className="boot-brand-logo"
            width="710"
            height="332"
            fetchpriority="high"
            decoding="sync"
            onError={(e) => { e.target.onerror = null; e.target.src = '/assets/vardhate-logo-white.png'; }}
          />
        </div>
        <div className={`boot-loading-text ${ready ? 'ready' : ''}`}>
          {ready ? (
            entering ? 'Loading...' : 'Click logo to enter'
          ) : (
            `INITIALIZING OS COGNITIVE ENGINES... [ ${progress}% ]`
          )}
        </div>
      </div>

      <div className="boot-intro" onClick={(e) => e.stopPropagation()}>
        <h1><span>{HOME_HEADING[0]}</span> <span>{HOME_HEADING[1]}</span></h1>
        <nav aria-label="Main">
          {MAIN_LINKS.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>
      </div>

      {/* Boot stage socials */}
      <div className="boot-social-footer" style={{ pointerEvents: 'auto' }}>
        <a href="https://www.facebook.com/vardhate.in" aria-label="Facebook" target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
        </a>
        <a href="https://www.instagram.com/vardhate.in/reels/" aria-label="Instagram" target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
        </a>
        <a href="https://www.youtube.com/@Vardhate-in" aria-label="YouTube" target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon></svg>
        </a>
        <a href="https://www.linkedin.com/company/vardhate.in" aria-label="LinkedIn" target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
        </a>
      </div>

      <nav className="boot-areas" aria-label="Areas we serve" onClick={(e) => e.stopPropagation()}>
        {AREA_LINKS.map(([place, href]) => <a key={href} href={href}>{place}</a>)}
      </nav>
    </div>
  </section>
);

export default EntryScreen;
