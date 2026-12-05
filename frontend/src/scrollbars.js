// Scrollbars stay hidden until something scrolls, then fade out again shortly after scrolling stops.
// While scrolling, <html> has the class "is-scrolling"; index.css shows the scrollbar thumbs only then.

const HIDE_DELAY_MS = 900;

export const watchScrolling = (root = document.documentElement) => {
  let timer = null;

  const onScroll = () => {
    root.classList.add('is-scrolling');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => root.classList.remove('is-scrolling'), HIDE_DELAY_MS);
  };

  // Scroll events do not bubble, so listen in the capture phase to catch inner scroll areas too
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });

  return () => {
    document.removeEventListener('scroll', onScroll, { capture: true });
    window.clearTimeout(timer);
    root.classList.remove('is-scrolling');
  };
};
