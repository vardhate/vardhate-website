import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { HEADER_LINKS } from '../utils/site';

// The header on every page except the entry screen and the menu. The app shows it in each room, and
// scripts/prerender-pages.js writes it into the plain HTML pages. Its styles are in frame.css.
const SiteHeader = ({ backHref, onBack, current }) => (
  <header className="site-header">
    <div className="site-header-inner">
      <a className="site-back" href={backHref} onClick={onBack}>
        <ArrowLeft size={18} aria-hidden="true" />
        <span>Back</span>
      </a>
      <a className="site-logo" href="/">
        <img src="/assets/vardhate-logo-header.webp" alt="Vardhate home" width="342" height="160" />
      </a>
      <nav aria-label="Main">
        {HEADER_LINKS.map(([label, href]) => (
          <a key={href} href={href} aria-current={href.replace('#', '') === current ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
    </div>
  </header>
);

export default SiteHeader;
