import React, { useEffect, useRef, useState } from 'react';

const LONGEST_WAIT = 2500;
const FADE_OUT = 1000;

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});

let loading;
// Fetches the scene and its pictures ahead of the click. Asking again returns the same download.
export const preparePlanetCrash = () => {
  loading ??= Promise.all([
    import('../utils/planet-scene'),
    loadImage('/assets/earth-day.webp'),
    loadImage('/assets/earth-clouds.webp')
  ]).catch((err) => {
    loading = undefined;
    throw err;
  });
  return loading;
};

// Visitors who ask for less motion or less data go straight in
export const canShowPlanetCrash = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData && 'WebGL2RenderingContext' in window;

// Three Earths crash until one is left. onReveal puts the inner screen underneath, onDone removes this layer.
const PlanetCrash = ({ onReveal, onDone }) => {
  const holderRef = useRef(null);
  const leaveRef = useRef(() => {});
  const [state, setState] = useState('waiting'); // waiting | playing | leaving

  useEffect(() => {
    let stop = () => {}, gone = false, left = false;
    const timers = [];
    const later = (action, delay) => timers.push(setTimeout(action, delay));
    const leave = () => {
      if (left) return;
      left = true;
      setState('leaving');
      onReveal();
      later(onDone, FADE_OUT);
    };
    leaveRef.current = leave;
    later(() => { if (!holderRef.current?.querySelector('canvas')) leave(); }, LONGEST_WAIT);

    preparePlanetCrash().then(([scene, ...images]) => {
      if (gone || left) return;
      const canvas = document.createElement('canvas');
      holderRef.current.appendChild(canvas);
      stop = scene.startPlanetScene(canvas, images, {
        onReady: () => {
          setState('playing');
          later(leave, scene.REVEAL_AT * 1000);
        },
        onSlow: leave
      });
    }).catch(leave);

    const handleKeyDown = (e) => { if (e.key === 'Escape') leave(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      stop();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className={`planet-crash ${state}`} ref={holderRef}>
      {state !== 'leaving' && (
        <button className="planet-crash-skip" onClick={(e) => { e.stopPropagation(); leaveRef.current(); }}>Skip</button>
      )}
    </div>
  );
};

export default PlanetCrash;
