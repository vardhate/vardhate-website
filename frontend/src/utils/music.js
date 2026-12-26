// The background music, on every page. The app imports this file, and scripts/prerender-pages.js puts it on
// the plain HTML pages as it is, so it must not import anything.
const TRACK = '/assets/epic-theme.mp3';
const OFF_KEY = 'vardhate_music_off';
const TIME_KEY = 'vardhate_music_time';
// Browsers allow sound only after one of these
const GESTURES = ['click', 'touchend', 'keydown'];

// Storage can be blocked. The music then starts from the beginning on each page.
const remember = (key, value) => {
  try { sessionStorage.setItem(key, value); } catch { /* blocked */ }
};
const recall = (key) => {
  try { return sessionStorage.getItem(key); } catch { return null; }
};

export const createMusic = (onChange) => {
  const audio = new Audio();
  audio.preload = 'none'; // about 1 MB, so fetch it only when the music starts
  audio.loop = true;
  audio.volume = 0.28;
  audio.src = TRACK;
  let wanted = false;

  const play = () => audio.play().then(stopWaiting, (err) => {
    if (err.name === 'NotAllowedError' && wanted) waitForGesture();
  });
  const onGesture = (event) => {
    if (event.target.closest?.('.sound-control-wrapper')) return; // the button decides for itself
    play();
  };
  const waitForGesture = () => GESTURES.forEach(name => document.addEventListener(name, onGesture));
  const stopWaiting = () => GESTURES.forEach(name => document.removeEventListener(name, onGesture));

  // The music goes on from where it was on the page before
  const saveTime = () => {
    if (audio.currentTime) remember(TIME_KEY, audio.currentTime);
  };
  const goToSavedTime = () => {
    const time = Number(recall(TIME_KEY));
    if (time > 0 && time < audio.duration) audio.currentTime = time;
  };
  const showState = () => onChange(!audio.paused);
  const onPageHide = () => {
    saveTime();
    audio.pause();
  };
  // The browser can bring back a page as it was left, for example with its back button
  const onPageShow = (event) => {
    if (!event.persisted) return;
    if (audio.readyState > 0) goToSavedTime();
    if (recall(OFF_KEY)) wanted = false;
    if (wanted) play();
  };

  audio.addEventListener('loadedmetadata', goToSavedTime);
  audio.addEventListener('play', showState);
  audio.addEventListener('pause', showState);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);

  return {
    // Does nothing if the visitor turned the music off on an earlier page
    start() {
      if (wanted || recall(OFF_KEY)) return;
      wanted = true;
      play();
    },
    toggle() {
      wanted = audio.paused;
      remember(OFF_KEY, wanted ? '' : '1');
      if (wanted) {
        play();
      } else {
        stopWaiting();
        audio.pause();
      }
    },
    destroy() {
      wanted = false;
      stopWaiting();
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      audio.pause();
    }
  };
};
