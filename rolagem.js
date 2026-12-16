import Lenis from './vendor/lenis/lenis.mjs';

const desktopMotion = window.matchMedia(
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
);
let lenis;

function updateScrollMode() {
  if (!desktopMotion.matches) {
    lenis?.destroy();
    lenis = undefined;
    return;
  }
  lenis ??= new Lenis({
    autoRaf: true,
    lerp: 0.16,
    syncTouch: false,
    stopInertiaOnNavigate: true,
  });
}

document.addEventListener('click', event => {
  if (!lenis || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

  const link = event.target.closest('a[href]');
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

  const url = new URL(link.href);
  const previousUrl = window.location.href;
  if (url.origin !== location.origin || url.pathname !== location.pathname ||
      url.search !== location.search || !url.hash) return;

  const target = document.getElementById(url.hash.slice(1));
  if (!target) return;

  event.preventDefault();
  const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const scrollMargin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const destination = window.scrollY + target.getBoundingClientRect().top - scrollPadding - scrollMargin;
  if (url.hash !== location.hash) {
    history.pushState(null, '', url.href);
    window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: previousUrl, newURL: url.href }));
  }

  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
  target.focus({ preventScroll: true });
  lenis.scrollTo(destination);
});

desktopMotion.addEventListener('change', updateScrollMode);
updateScrollMode();
