import React, { useRef, useState, useEffect } from 'react';
import SoundControl from './SoundControl';
import { createMusic } from '../utils/music';

const AudioManager = ({ inRoom, visible }) => {
  const [playing, setPlaying] = useState(false);
  const musicRef = useRef(null);

  useEffect(() => {
    musicRef.current = createMusic(setPlaying);
    return () => musicRef.current.destroy();
  }, []);

  // Start the music when the visitor clicks the logo to enter, or opens a room directly
  useEffect(() => {
    if (visible) musicRef.current.start();
  }, [visible]);

  if (!visible) return null;
  return <SoundControl inRoom={inRoom} playing={playing} onToggle={() => musicRef.current.toggle()} />;
};

export default AudioManager;
