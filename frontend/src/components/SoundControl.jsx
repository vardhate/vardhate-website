import React from 'react';

// The sound button. The app shows it, and scripts/prerender-pages.js writes it into the plain HTML pages.
// Its styles are in frame.css.
const SoundControl = ({ inRoom, playing = false, onToggle }) => (
  <div className={`sound-control-wrapper ${inRoom ? 'in-room' : ''}`}>
    <div className={`visualizer-container ${playing ? 'active' : ''}`}>
      <span className="bar"></span>
      <span className="bar"></span>
      <span className="bar"></span>
      <span className="bar"></span>
      <span className="bar"></span>
    </div>
    <button className="sound-toggle" onClick={onToggle} aria-label="Background music" aria-pressed={playing}>
      {playing ? '🔊' : '🔇'}
    </button>
  </div>
);

export default SoundControl;
