// @ts-check
/**
 * Light/dark choice. The page follows the device until the visitor picks a
 * theme; the choice is stored and applied before first paint by the inline
 * script in <head>. The control is plain text in the links row, "Light / Dark":
 * two buttons with aria-pressed, the active one shown as bold text and the
 * other as a link. A choice also reaches other open tabs. While switching, the
 * colour tokens fade over 0.3s (site.css), unless reduced motion is on.
 */
import { prefersReducedMotion } from './motion.js';

const KEY = 'theme';
/** Slightly longer than the 0.3s fade in site.css, so it is never cut short. */
const FADE_MS = 350;
const BG = { light: '#ffffff', dark: '#111111' };
const root = document.documentElement;
const system = window.matchMedia('(prefers-color-scheme: dark)');
/** @type {HTMLButtonElement[]} */
let buttons = [];
let fadeTimer = 0;

/** @returns {'light' | 'dark'} */
const current = () => {
  const chosen = root.dataset.theme;
  if (chosen === 'light' || chosen === 'dark') return chosen;
  return system.matches ? 'dark' : 'light';
};

function sync() {
  const theme = current();
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.themeSet === theme));
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    const device = meta.getAttribute('media')?.includes('dark') ? 'dark' : 'light';
    meta.setAttribute('content', BG[root.dataset.theme ? theme : device]);
  }
}

export function initTheme() {
  buttons = [...document.querySelectorAll('[data-theme-set]')].filter((el) => el instanceof HTMLButtonElement);
  for (const button of buttons) {
    button.closest('li')?.removeAttribute('hidden');
    button.addEventListener('click', () => {
      const theme = button.dataset.themeSet;
      if ((theme === 'light' || theme === 'dark') && theme !== current()) setTheme(theme);
    });
  }
  system.addEventListener('change', sync);
  // Another tab changed the theme, or this page comes back from the
  // back/forward cache, where it couldn't hear about a change.
  window.addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) restore();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restore();
  });
  sync();
}

/** Applies the stored choice, or goes back to following the device. */
function restore() {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === 'light' || stored === 'dark') root.dataset.theme = stored;
    else delete root.dataset.theme;
  } catch {
    // Storage blocked: keep what is on screen.
  }
  sync();
}

/** Switches to the other theme. Also used by the T shortcut. */
export function toggleTheme() {
  setTheme(current() === 'dark' ? 'light' : 'dark');
}

/** @param {'light' | 'dark'} next */
function setTheme(next) {
  if (!prefersReducedMotion()) {
    root.classList.add('is-theming');
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(() => root.classList.remove('is-theming'), FADE_MS);
  }
  root.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Storage can be blocked; the choice still applies for this visit.
  }
  sync();
}
