import { midia } from './midia-config.js';

function mediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, import.meta.url);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function createVideo(item, fallbackPoster, label) {
  const source = mediaUrl(item?.src);
  if (!source) return null;
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'none';
  video.src = source;
  video.poster = mediaUrl(item.capa) ?? fallbackPoster;
  video.setAttribute('aria-label', item.legenda || label);
  return video;
}

const story = document.querySelector('[data-story-media]');
if (story && midia.institucional) {
  const image = story.querySelector('img');
  const video = createVideo(midia.institucional, image.src, 'Vídeo institucional da Ébano');
  if (video) {
    video.addEventListener('error', () => video.replaceWith(image), { once: true });
    image.replaceWith(video);
  }
}

const gallery = document.querySelector('[data-kit-videos]');
if (gallery) {
  const rail = gallery.querySelector('.kit-videos__rail');
  for (const item of midia.kit) {
    const video = createVideo(item, '', 'Vídeo do Kit de Afrodite');
    if (!video) continue;
    const card = document.createElement('li');
    const figure = document.createElement('figure');
    figure.append(video);
    if (item.legenda) {
      const caption = document.createElement('figcaption');
      caption.textContent = item.legenda;
      figure.append(caption);
    }
    card.append(figure);
    rail.append(card);
  }

  if (rail.children.length) {
    rail.tabIndex = 0;
    const prev = gallery.querySelector('[data-video-prev]');
    const next = gallery.querySelector('[data-video-next]');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

    function setArrow(button, visible) {
      if (!visible && document.activeElement === button) rail.focus({ preventScroll: true });
      button.hidden = !visible;
    }

    function updateArrows() {
      setArrow(prev, rail.scrollLeft > 2);
      setArrow(next, rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 2);
    }

    function move(direction) {
      const [first, second] = rail.children;
      if (!second) return;
      const step = second.offsetLeft - first.offsetLeft;
      rail.scrollBy({ left: direction * step, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }

    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    rail.addEventListener('keydown', event => {
      if (event.target !== rail || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    });
    rail.addEventListener('scroll', updateArrows, { passive: true });
    new ResizeObserver(updateArrows).observe(rail);
    updateArrows();
  }
}
