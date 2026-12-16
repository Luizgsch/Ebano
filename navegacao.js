const header = document.querySelector('.site-header');
const menuButton = header.querySelector('.menu-toggle');
const menuCaption = menuButton.querySelector('.menu-caption');
const navigation = header.querySelector('.site-nav');
const navLinks = [...navigation.querySelectorAll('a')];
const defaultNavLink = navigation.querySelector('[aria-current]');
const mobile = window.matchMedia('(max-width: 56rem)');
const main = document.querySelector('main');

if (document.querySelector('.home') && window.location.hash === '#meus-pedidos') {
  window.location.replace('meus-pedidos.html');
}

function updateHeaderOffset() {
  document.documentElement.style.setProperty('--altura-cabecalho', `${header.offsetHeight}px`);
}

const headerObserver = new ResizeObserver(updateHeaderOffset);
headerObserver.observe(header);

document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView();
});

function setMenuOpen(isOpen) {
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuCaption.textContent = isOpen ? 'Fechar' : 'Menu';
  updateHeaderOffset();
}

function updateMenuMode() {
  const focusInMenu = navigation.contains(document.activeElement);
  const focusOnButton = document.activeElement === menuButton;
  menuButton.hidden = !mobile.matches;
  setMenuOpen(mobile.matches && focusInMenu);

  if (!mobile.matches && focusOnButton) {
    (navigation.querySelector('[aria-current]') ?? navLinks[0]).focus();
  }
}

function updateCurrentLink() {
  const hash = window.location.hash;
  const samePageLinks = navLinks.filter((link) => link.pathname === window.location.pathname);
  const current = samePageLinks.find((link) => link.hash === hash)
    ?? samePageLinks.find((link) => !link.hash)
    ?? defaultNavLink;
  const currentState = ['#produtos', '#sobre'].includes(current?.hash) ? 'location' : 'page';

  for (const link of navLinks) {
    if (link === current) link.setAttribute('aria-current', currentState);
    else link.removeAttribute('aria-current');
  }
}

menuButton.addEventListener('click', () => {
  setMenuOpen(menuButton.getAttribute('aria-expanded') === 'false');
});

header.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    event.preventDefault();
    setMenuOpen(false);
    menuButton.focus();
  }
});

header.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

  const link = event.target.closest('a');
  if (link && mobile.matches && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    if (link.pathname === window.location.pathname && link.hash) {
      requestAnimationFrame(() => document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true }));
    }
  }
});

window.addEventListener('hashchange', updateCurrentLink);
mobile.addEventListener('change', updateMenuMode);
updateCurrentLink();
updateMenuMode();
