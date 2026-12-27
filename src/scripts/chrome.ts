// Page chrome shared by every reading page: the reading progress bar and the scroll-to-top button.
// The markup lives in ScrollProgress.astro and ScrollTopButton.astro. Neither is rendered on the
// gateway, so each initialiser returns early when its element is missing.

function initScrollProgress() {
  const bar = document.querySelector('[data-scroll-progress]');
  if (!(bar instanceof HTMLDivElement)) return;

  const sync = () => {
    const root = document.documentElement;
    const body = document.body;
    const scrollTop = root.scrollTop || body.scrollTop;
    const scrollHeight = root.scrollHeight || body.scrollHeight;
    const available = scrollHeight - root.clientHeight;
    const progress = available > 0 ? Math.min(100, Math.max(0, (scrollTop / available) * 100)) : 0;
    bar.style.width = `${progress}%`;
  };

  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}

function initScrollTop() {
  const button = document.querySelector('[data-scroll-top]');
  if (!(button instanceof HTMLButtonElement)) return;

  const sync = () => {
    button.hidden = window.scrollY < 560;
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    // Move keyboard focus with the scroll, so the next Tab starts at the top of the content.
    const main = document.getElementById('main');
    if (main instanceof HTMLElement) main.focus({ preventScroll: true });
  });

  window.addEventListener('scroll', sync, { passive: true });
  sync();
}

function initChrome() {
  initScrollProgress();
  initScrollTop();
}

// Module scripts run after parsing, but keep the guard so the timing matches the old inline scripts.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChrome, { once: true });
} else {
  initChrome();
}
