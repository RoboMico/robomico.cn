import { displaySearch } from '../components/search-display';

const MOBILE_TOPBAR_QUERY = '(max-width: 849px)';
const MARQUEE_SPEED = 20; // px per second
const MARQUEE_MIN_DURATION = 7; // seconds
const MARQUEE_EDGE = 16; // keep in sync with the fade mask width in CSS

function initMobileTitleMarquee() {
  const title = document.getElementById('topbar-mobile-title');
  const text = title?.querySelector('.topbar-mobile-title-text');
  if (!title || !text) {
    return;
  }

  const mobileQuery = window.matchMedia(MOBILE_TOPBAR_QUERY);
  let ticking = false;

  const update = () => {
    title.classList.remove('is-overflowing');
    title.style.removeProperty('--marquee-distance');
    title.style.removeProperty('--marquee-duration');

    if (!mobileQuery.matches) {
      return;
    }

    const textWidth = text.scrollWidth;
    const containerWidth = title.clientWidth;
    if (textWidth <= containerWidth + 1) {
      return;
    }

    const distance = Math.ceil(
      textWidth - containerWidth + MARQUEE_EDGE * 2
    );
    const duration = Math.max(
      MARQUEE_MIN_DURATION,
      distance / (MARQUEE_SPEED * 0.44)
    );

    title.style.setProperty('--marquee-distance', `${distance}px`);
    title.style.setProperty('--marquee-duration', `${duration.toFixed(2)}s`);
    title.classList.add('is-overflowing');
  };

  const scheduleUpdate = () => {
    if (ticking) {
      return;
    }
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  };

  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);

  if (typeof mobileQuery.addEventListener === 'function') {
    mobileQuery.addEventListener('change', scheduleUpdate);
  } else if (typeof mobileQuery.addListener === 'function') {
    mobileQuery.addListener(scheduleUpdate);
  }

  if (document.fonts?.ready) {
    document.fonts.ready.then(scheduleUpdate);
  }

  update();
}

export function initTopbar() {
  displaySearch();
  initMobileTitleMarquee();
}
