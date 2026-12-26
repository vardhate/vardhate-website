import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import CanvasEngine from './components/CanvasEngine';
import AudioManager from './components/AudioManager';
import EntryScreen from './components/EntryScreen';
import SocialDock from './components/SocialDock';
import PlanetCrash, { canShowPlanetCrash, preparePlanetCrash } from './components/PlanetCrash';
import { fetchDatabase } from './utils/api';
import { VARDHATE_DEFAULT_DATA } from './utils/default-data';
import { TRANSLATIONS } from './utils/translations';
import { isBlogPath, slugFromPath } from './utils/blog';
import { GOOGLE_RATING, MAP_URL } from './utils/site';
import { 
  Brain, 
  TrendingUp, 
  Briefcase, 
  Video, 
  Cpu, 
  Activity, 
  BookOpen, 
  Newspaper,
  Terminal,
  Shield,
  BarChart3,
  Users
} from 'lucide-react';

// The entry screen does not need these, so they load separately. A page left open during an update asks
// for files that are gone, and a reload fetches the current ones.
const loadLater = (load) => lazy(() => load().then((part) => {
  sessionStorage.removeItem('vardhate_reloaded');
  return part;
}, (err) => {
  if (sessionStorage.getItem('vardhate_reloaded')) throw err;
  sessionStorage.setItem('vardhate_reloaded', '1');
  window.location.reload();
  return new Promise(() => {});
}));
const loadRoom = () => import('./components/RoomOverlay');
const RoomOverlay = loadLater(loadRoom);
const AdminPanel = loadLater(() => import('./components/AdminPanel'));
const PasswordGate = loadLater(() => import('./components/PasswordGate'));
const Viewer = loadLater(() => import('./components/Viewer'));

const LONGEST_LOADING = 6000;

const IconMap = {
  brain: Brain,
  "trending-up": TrendingUp,
  briefcase: Briefcase,
  video: Video,
  cpu: Cpu,
  activity: Activity,
  "book-open": BookOpen,
  newspaper: Newspaper,
  terminal: Terminal,
  shield: Shield,
  chart: BarChart3,
  users: Users
};

// A portal with an href opens that page. The others open a room inside the app.
const PORTALS = [
  { id: "services", label: "Services", code: "01", icon: "activity" },
  { id: "results", label: "Results", code: "02", icon: "chart", href: "/results" },
  { id: "about", label: "About", code: "03", icon: "users", href: "/about" },
  { id: "brand-lab", label: "Brand Lab", code: "04", icon: "brain" },
  { id: "growth-engine", label: "Growth Engine", code: "05", icon: "trending-up" },
  { id: "trust-wall", label: "Trust Wall", code: "06", icon: "shield" },
  { id: "creative-studio", label: "Creative Studio", code: "07", icon: "video" },
  { id: "ai-systems", label: "AI Systems", code: "08", icon: "cpu" },
  { id: "insights", label: "Insights", code: "09", icon: "book-open" },
  { id: "blog", label: "Blog", code: "10", icon: "newspaper" },
  { id: "contact", label: "Contact", code: "11", icon: "terminal" }
];

const PortalButton = ({ portal, onEnter, ...props }) =>
  portal.href
    ? <a href={portal.href} {...props} />
    : <button onClick={() => onEnter(portal)} {...props} />;

const findRoom = (id) => PORTALS.find(p => p.id === id && !p.href) || null;
const BLOG_PORTAL = findRoom('blog');
// "#services" is a room, and "#services/meta-ads" is one item inside it
const portalFromUrl = () => isBlogPath() ? BLOG_PORTAL : findRoom(window.location.hash.slice(1).split('/')[0]);
const MENU_URL = '/#menu';
const stageFromUrl = () => {
  if (portalFromUrl()) return 'room';
  return window.location.hash === '#menu' ? 'center' : 'boot';
};
// One level up: a blog post to the blog, an item to its room, a room to the menu
const parentUrl = () => {
  if (isBlogPath()) return slugFromPath() ? '/blog' : MENU_URL;
  const [room, item] = window.location.hash.split('/');
  return item ? `/${room}` : MENU_URL;
};

const App = () => {
  // A shared /blog, /#services or /#menu link opens there directly instead of on the boot screen
  const [stage, setStage] = useState(stageFromUrl); // boot | warp | center | room | password | admin | viewer
  const [db, setDb] = useState(null);
  const [activePortal, setActivePortal] = useState(portalFromUrl);
  const [bootProgress, setBootProgress] = useState(0);

  const lang = 'en';

  const [showPartners, setShowPartners] = useState(false);
  const [particles, setParticles] = useState([]);
  const [locationOpen, setLocationOpen] = useState(false);

  const handleLogoDoubleClick = () => {
    setShowPartners(prev => !prev);
    
    // Generate 40 particles for the dissolve effect
    const newParticles = Array.from({ length: 40 }).map((_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 40 + Math.random() * 120;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      const delay = Math.random() * 0.3;
      return { id: i, tx, ty, delay };
    });
    setParticles(newParticles);
    
    // Auto clear particles
    setTimeout(() => {
      setParticles([]);
    }, 1000);
  };
  const [bootReady, setBootReady] = useState(false);
  const [entering, setEntering] = useState(false);
  const [crashing, setCrashing] = useState(false);
  const [charged, setCharged] = useState(false);
  const [ripples, setRipples] = useState([]);
  
  // Authenticated state persistence for viewer / admin
  const [authRole, setAuthRole] = useState(null);

  // Keyboard hooks for environment shifts and Konami code
  const [envShift, setEnvShift] = useState(0);
  const [orbitOffset, setOrbitOffset] = useState(0);
  const konamiRef = useRef([]);

  const cursorDotRef = useRef(null);
  const cursorGlowRef = useRef(null);

  // Auto-rotating planetary orbits loop
  useEffect(() => {
    if (stage !== 'center') return;
    let animationFrame;
    const animate = () => {
      setOrbitOffset(prev => (prev + 0.08) % 360); // smooth, slow orbit velocity
      animationFrame = requestAnimationFrame(animate);
    };
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [stage]);

  // Custom cursor mouse movement tracking
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (cursorDotRef.current) {
        cursorDotRef.current.style.left = `${e.clientX}px`;
        cursorDotRef.current.style.top = `${e.clientY}px`;
      }
      if (cursorGlowRef.current) {
        cursorGlowRef.current.style.left = `${e.clientX}px`;
        cursorGlowRef.current.style.top = `${e.clientY}px`;
      }
    };

    const handleMouseOver = (e) => {
      const isHoverable = e.target.closest('a, button, [role="button"], input, textarea, select, .orbit-portal-btn, .studio-carousel-btn');
      if (isHoverable) {
        cursorDotRef.current?.classList.add('custom-cursor-hover-dot');
        cursorGlowRef.current?.classList.add('custom-cursor-hover-glow');
      } else {
        cursorDotRef.current?.classList.remove('custom-cursor-hover-dot');
        cursorGlowRef.current?.classList.remove('custom-cursor-hover-glow');
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseover', handleMouseOver);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseover', handleMouseOver);
    };
  }, []);

  // Fetch website configuration from PHP API
  useEffect(() => {
    const loadData = async () => {
      try {
        const config = await fetchDatabase();
        setDb(config);
      } catch (err) {
        console.warn("API load failed, falling back to local defaults.", err);
        setDb(VARDHATE_DEFAULT_DATA);
      }
    };
    loadData();
  }, []);

  // 1. Boot screen loading percentage ticker
  useEffect(() => {
    if (stage !== 'boot') return;
    const interval = setInterval(() => {
      setBootProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setBootReady(true);
          return 100;
        }
        const step = Math.floor(Math.random() * 8) + 2;
        return Math.min(100, prev + step);
      });
    }, 90);
    return () => clearInterval(interval);
  }, [stage]);

  // Fetch the planet scene once the entry screen has settled, so it is ready for the click
  useEffect(() => {
    if (stage === 'boot' && bootReady && canShowPlanetCrash()) preparePlanetCrash().catch(() => {});
  }, [stage, bootReady]);

  // 2. Click shockwave ripple burst (on background only)
  const handleSingleClick = (e) => {
    // Avoid triggering ripple on interactive elements to prevent visual clutter
    if (e.target.closest('button, a, input, textarea, select')) return;
    
    const id = Date.now();
    const newRipple = { id, x: e.clientX, y: e.clientY };
    setRipples(prev => [...prev, newRipple]);
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== id));
    }, 1500);
  };

  // 3. Environment orbits rotation (Spacebar shift)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Space shifts orbit rotation angles, except while someone is typing
      if (e.code === 'Space' && !e.target.closest('input, textarea') && (stage === 'center' || stage === 'room')) {
        e.preventDefault();
        setEnvShift(prev => prev + 45);
      }

      // Track Konami Code keys
      const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
      konamiRef.current.push(e.key);
      if (konamiRef.current.length > konami.length) {
        konamiRef.current.shift();
      }
      if (JSON.stringify(konamiRef.current) === JSON.stringify(konami)) {
        setCharged(true);
        alert("[SYSTEM] OS CHARGED - QUANTUM TUNNELING SECURED.");
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [stage]);

  // 4. Enter OS warp sequence
  const handleBootClick = async () => {
    if (!bootReady || entering) return;
    loadRoom().catch(() => {});
    if (!canShowPlanetCrash()) {
      warpIn();
      return;
    }
    // On a slow connection the planet scene may still be downloading, so wait for it a little
    setEntering(true);
    const loaded = await Promise.race([
      preparePlanetCrash().then(() => true, () => false),
      new Promise(resolve => setTimeout(resolve, LONGEST_LOADING, false))
    ]);
    setEntering(false);
    if (loaded) {
      setStage('warp');
      setCrashing(true);
    } else {
      warpIn();
    }
  };

  const warpIn = () => {
    setStage('warp');
    
    // Play virtual entry shockwave burst
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;
    const id = Date.now();
    setRipples(prev => [...prev, { id, x: cx, y: cy, isBoot: true }]);

    setTimeout(() => {
      setStage('center');
    }, 850);
  };

  // 5. Navigate to a portal room (with URL hash)
  const enterRoom = (portal) => {
    setActivePortal(portal);
    setStage('room');
    window.history.pushState({ portal: portal.id }, '', portal.id === 'blog' ? '/blog' : `/#${portal.id}`);
  };

  // 6. The Back button in a room. The address decides what shows, as with the browser's own buttons.
  const handleRoomBack = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return; // let the browser open a new tab
    event.preventDefault();
    window.history.pushState({}, '', parentUrl());
    document.querySelector('.room-stage-viewport')?.scrollTo(0, 0);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  // 7. Browser back/forward button support
  useEffect(() => {
    const handlePopState = () => {
      const portal = portalFromUrl();
      if (portal) {
        setActivePortal(portal);
        setStage('room');
      } else if (stage === 'room') {
        setStage('center');
        setActivePortal(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [stage]);

  // The menu has its own address, so going back from another page returns here and not to the boot screen
  useEffect(() => {
    if (stage === 'center') window.history.replaceState({}, '', MENU_URL);
  }, [stage]);

  // 8. Security Password handler
  const handleAuthSuccess = (role, redirect) => {
    setAuthRole(role);
    setStage(redirect);
  };

  if (!db && stage !== 'boot') {
    return (
      <div className="loader-overlay" style={{ visibility: 'visible', opacity: 1, background: '#050505' }}>
        <div className="loader-spinner"></div>
        <p style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Initializing VARDHATE OS...</p>
      </div>
    );
  }

  return (
    <div 
      onClick={handleSingleClick}
      onDoubleClick={handleLogoDoubleClick}
      className="app-shell"
    >
      {/* Custom Cursor elements */}
      <div ref={cursorDotRef} className="custom-cursor-dot" style={{ visibility: locationOpen ? 'hidden' : 'visible' }} />
      <div ref={cursorGlowRef} className="custom-cursor-glow" style={{ visibility: locationOpen ? 'hidden' : 'visible' }} />
      
      {/* Background drifting stars */}
      <CanvasEngine stage={crashing && stage === 'warp' ? 'boot' : stage} />

      {/* Floating Shockwave ripples */}
      {ripples.map(r => (
        <span 
          key={r.id} 
          className="shockwave-burst ripple-animate" 
          style={{
            left: r.x,
            top: r.y,
            borderColor: r.isBoot ? '#facc15' : 'var(--accent)',
            boxShadow: r.isBoot ? '0 0 50px rgba(250,204,21,0.5)' : '0 0 35px rgba(37,99,235,0.4)',
            width: r.isBoot ? '1500px' : '400px',
            height: r.isBoot ? '1500px' : '400px'
          }}
        />
      ))}

      {/* Ambient background sound control */}
      <AudioManager inRoom={stage === 'room'} visible={(stage !== 'boot' || entering) && stage !== 'admin' && stage !== 'password'} />

      {/* ------------------------------------------------------------- */}
      {/* STAGE SWITCH ROUTER */}
      {/* ------------------------------------------------------------- */}

      {/* A. BOOT/STARTING STAGE */}
      {stage === 'boot' && (
        <EntryScreen progress={bootProgress} ready={bootReady} entering={entering} onEnter={handleBootClick} />
      )}

      {/* B. WARP STAGE (Transition phase) */}
      {stage === 'warp' && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 6 }} />
      )}

      {/* Three Earths crash until one is left, then the command center shows through */}
      {crashing && <PlanetCrash onReveal={() => setStage('center')} onDone={() => setCrashing(false)} />}

      {/* C. MAIN COMMAND CENTER DASHBOARD STAGE */}
      {stage === 'center' && (
        <section className="stage-section active" id="stage-center" style={{ zIndex: 4 }}>
          {/* Logo center branding */}
          <div className="center-branding" style={{ pointerEvents: 'auto' }}>
            <div 
              className="living-logo-container" 
              onClick={handleLogoDoubleClick}
              style={{ 
                position: 'relative', 
                width: '320px', 
                height: '320px', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center',
                cursor: 'pointer',
                pointerEvents: 'auto',
                margin: '0 auto 1.5rem'
              }}
            >
              {/* Logo image (disappears on showPartners) */}
              <img 
                src="/assets/vardhate-logo-white-full.png"
                alt="VARDHATE Logo" 
                className={`living-logo-img breathing ${showPartners ? 'logo-dissolve' : ''}`} 
                onError={(e) => { e.target.onerror = null; e.target.src = '/assets/vardhate-logo-white.png'; }}
                style={{
                  position: 'absolute',
                  maxWidth: '100%',
                  maxHeight: '100%',
                  opacity: showPartners ? 0 : 1,
                  transform: showPartners ? 'scale(0.3) rotate(180deg)' : 'scale(1)',
                  filter: showPartners ? 'blur(10px)' : 'drop-shadow(0 0 15px rgba(255, 255, 255, 0.25))',
                  transition: 'all 0.8s cubic-bezier(0.6, -0.28, 0.735, 0.045)',
                  pointerEvents: 'none'
                }}
              />

              {/* Partners image (appears on showPartners) */}
              <img 
                src="/assets/partner_image.webp" 
                alt="Vardhate Partners" 
                className={`living-logo-img breathing ${showPartners ? 'partner-appear' : ''}`}
                onError={(e) => { e.target.onerror = null; }}
                style={{
                  position: 'absolute',
                  width: '90%',
                  height: '90%',
                  borderRadius: '50%',
                  border: '3px solid var(--accent)',
                  boxShadow: '0 0 25px rgba(36, 80, 164, 0.6)',
                  objectFit: 'cover',
                  objectPosition: 'center calc(100% + 30px)',
                  opacity: showPartners ? 1 : 0,
                  transform: showPartners ? 'scale(1) rotate(0deg)' : 'scale(0.3) rotate(-180deg)',
                  filter: showPartners ? 'drop-shadow(0 0 15px rgba(36, 80, 164, 0.5))' : 'blur(10px)',
                  transition: 'all 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                  pointerEvents: 'none'
                }}
              />

              {/* Particle Dots Burst Overlay */}
              {particles.map(p => (
                <span 
                  key={p.id}
                  className="dissolve-particle"
                  style={{
                    position: 'absolute',
                    width: '6px',
                    height: '6px',
                    background: 'var(--accent)',
                    borderRadius: '50%',
                    boxShadow: '0 0 8px var(--accent)',
                    pointerEvents: 'none',
                    left: '50%',
                    top: '50%',
                    '--tx': `${p.tx}px`,
                    '--ty': `${p.ty}px`,
                    animation: 'particle-disperse 1s forwards ease-out',
                    animationDelay: `${p.delay}s`
                  }}
                />
              ))}
            </div>
            <p className="center-subtext" style={{ textShadow: charged ? '0 0 15px #10b981' : '' }}>
              {charged ? 'QUANTUM SECURITY STRIKE' : (db.settings.tagline || 'CONSUMER DECISION COMPANY')}
            </p>
          </div>

          {/* Elliptical Orbits (Desktop Orbits) */}
          <div className="orbit-paths-container" aria-hidden="true">
            <svg className="orbit-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
              <ellipse cx="50" cy="50" rx="42" ry="34" className="orbit-ellipse" style={{ stroke: charged ? '#10b98130' : '' }} />
              <ellipse cx="50" cy="50" rx="30" ry="24" className="orbit-ellipse-inner" style={{ stroke: charged ? '#10b98140' : '' }} />
            </svg>

            {PORTALS.map((portal, i) => {
              // Calculate angles + environment shifts + auto-orbit offset
              const angleRad = ((i * 360 / PORTALS.length - 90 + envShift + orbitOffset) * Math.PI) / 180;
              const x = 50 + Math.cos(angleRad) * 42;
              const y = 50 + Math.sin(angleRad) * 34;

              return (
                <PortalButton 
                  key={portal.id}
                  portal={portal}
                  onEnter={enterRoom}
                  className="orbit-portal-btn"
                  style={{
                    position: 'absolute',
                    left: `${x}%`,
                    top: `${y}%`,
                    transform: 'translate(-50%, -50%)',
                    borderColor: charged ? '#10b981' : ''
                  }}
                >
                  <div className="portal-button-circle" style={{ background: charged ? '#064e3b' : '' }}>
                    <span className="portal-button-code" style={{ color: charged ? '#10b981' : '' }}>{portal.code}</span>
                    <span className="portal-button-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {(() => {
                        const PortalIcon = IconMap[portal.icon] || Cpu;
                        return <PortalIcon size={28} strokeWidth={1.6} />;
                      })()}
                    </span>
                  </div>
                  <span className="portal-button-label" style={{ color: charged ? '#10b981' : 'white' }}>
                    {TRANSLATIONS[lang][portal.id] || portal.label}
                  </span>
                </PortalButton>
              );
            })}
          </div>

          {/* Mobile Grid Layout Fallback (Mobile View Only) */}
          <div className="mobile-portals-grid">
            {PORTALS.map(portal => {
              const PortalIcon = IconMap[portal.icon] || Cpu;
              return (
                <PortalButton key={portal.id} portal={portal} onEnter={enterRoom} className="portal-card-btn">
                  <span className="portal-card-code">{portal.code}</span>
                  <span className="portal-card-icon" style={{ color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0.35rem 0' }}>
                    <PortalIcon size={26} strokeWidth={1.6} />
                  </span>
                  <span className="portal-card-label">
                    {TRANSLATIONS[lang][portal.id] || portal.label}
                  </span>
                </PortalButton>
              );
            })}
          </div>
        </section>
      )}

      <Suspense fallback={null}>
        {/* D. SECTOR ROOM STAGE */}
        {stage === 'room' && activePortal && (
          <RoomOverlay 
            key={activePortal.id}
            portal={activePortal} 
            db={db} 
            lang={lang}
            backHref={MENU_URL}
            onBack={handleRoomBack} 
          />
        )}

        {/* E. AUTHENTICATION PASSWORD GATE STAGE */}
        {stage === 'password' && (
          <PasswordGate onSuccess={handleAuthSuccess} />
        )}

        {/* F. SCRIPT READER WORKSPACE STAGE */}
        {stage === 'viewer' && (
          <Viewer db={db} onExit={() => setStage('center')} />
        )}

        {/* G. CMS CONTROL PANEL STAGE */}
        {stage === 'admin' && (
          <AdminPanel 
            db={db} 
            onUpdateDB={(newDB) => setDb(newDB)} 
            onExit={() => setStage('center')} 
          />
        )}
      </Suspense>

      {/* ------------------------------------------------------------- */}
      {/* GLOBAL HUD & FLOATING DOCK */}
      {/* ------------------------------------------------------------- */}
      
      {(stage === 'center' || stage === 'room') && (
        <>
          <SocialDock onLocation={() => setLocationOpen(true)} />

          {/* OS HUD controls instruction text */}
          <div className="os-footer-instructions" id="os-footer-info" style={{ opacity: 1, pointerEvents: 'none' }}>
            {TRANSLATIONS[lang].footerInstructions}
          </div>
        </>
      )}

      {/* Location Dialog */}
      {locationOpen && (
        <div
          className="location-backdrop"
          onClick={() => setLocationOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 100000,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            className="location-dialog" onClick={e => e.stopPropagation()}
            style={{
              background: '#0a0a0a', border: '1px solid rgba(36,80,164,0.5)',
              borderRadius: '20px',
              width: '100%', maxWidth: '600px',
              boxShadow: '0 30px 80px rgba(0,0,0,0.8), 0 0 40px rgba(36,80,164,0.2)'
            }}
          >
            {/* Dialog header */}
            <div style={{ padding: '1.5rem 1.75rem', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#2450a4', boxShadow: '0 0 10px #2450a4', animation: 'locationPing 1.8s infinite', display: 'inline-block' }} />
                  <span style={{ fontSize: '0.7rem', letterSpacing: '0.12em', color: '#4a7fd4', fontWeight: 700 }}>LIVE LOCATION</span>
                </div>
                <h3 style={{ color: 'white', fontWeight: 900, fontSize: '1.2rem', margin: '0.25rem 0 0' }}>Vardhate HQ — Surat, India</h3>
                <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.82rem', margin: '0.2rem 0 0' }}>📍 403, YAMUNA CHOWK, KBC, Surat, Gujarat - 394101</p>
              </div>
              <button onClick={() => setLocationOpen(false)} style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', width: '36px', height: '36px', borderRadius: '50%', cursor: 'pointer', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>✕</button>
            </div>
            {/* Map embed */}
            <div style={{ position: 'relative', height: '240px' }}>
              <iframe
                title="Vardhate Location Map"
                width="100%"
                height="100%"
                style={{ border: 0, display: 'block' }}
                loading="lazy"
                allowFullScreen
                src="https://maps.google.com/maps?q=21.2321332,72.8779271&z=16&output=embed"
              />
            </div>

            {/* Copied by hand from the Google Business Profile. Update GOOGLE_RATING in utils/site.js when it changes. */}
            <div style={{ padding: '1.25rem 1.75rem', background: 'rgba(255,255,255,0.02)', borderTop: '1px solid rgba(255,255,255,0.07)', maxHeight: '200px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: 900, color: 'white' }}>{GOOGLE_RATING.value}</span>
                  <span style={{ color: '#facc15', fontSize: '0.9rem', letterSpacing: '0.1em' }}>⭐⭐⭐⭐⭐</span>
                  <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>({GOOGLE_RATING.count} Google reviews, {GOOGLE_RATING.asOf})</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                {[
                  { name: "Bite Export", rating: "⭐⭐⭐⭐⭐", text: "Excellent marketing strategy and support. Our business started getting more customers after working with them." },
                  { name: "Chandresh Jasoliya", rating: "⭐⭐⭐⭐⭐", text: "Nice work best digital marketing agency" },
                  { name: "Divyesh Radadiya", rating: "⭐⭐⭐⭐⭐", text: "Best digital marketing solution provided" }
                ].map((rev, idx) => (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px', padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <span style={{ color: 'white', fontWeight: 800, fontSize: '0.82rem' }}>{rev.name}</span>
                      <span style={{ fontSize: '0.7rem', color: '#facc15' }}>{rev.rating}</span>
                    </div>
                    <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', lineHeight: 1.4, margin: 0 }}>"{rev.text}"</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer links */}
            <div style={{ padding: '1.25rem 1.75rem', borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <a href={MAP_URL} target="_blank" rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.7rem 1.4rem', borderRadius: '10px', background: '#2450a4', color: 'white', textDecoration: 'none', fontWeight: 800, fontSize: '0.85rem', boxShadow: '0 4px 15px rgba(36,80,164,0.4)' }}>
                🗺️ Open Live Google Maps Location & Reviews
              </a>
              <a href="tel:+919081105344"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.65rem 1.2rem', borderRadius: '10px', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '0.82rem' }}>
                📞 +91 90811 05344
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
