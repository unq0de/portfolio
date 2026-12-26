// @ts-check
/**
 * Auto/light/dark choice. On Auto, the default, the page follows the device:
 * that is pure CSS (prefers-color-scheme), so it also works without this
 * script. Light or Dark overrides the device; the choice is stored and applied
 * before first paint by the inline script in <head>, and Auto removes it again.
 * The control is plain text in the links row, "Auto / Light / Dark": three
 * buttons with aria-pressed, the active one shown as bold text and the others
 * as links. A choice also reaches other open tabs. While switching, the colour
 * tokens fade over 0.3s (site.css), unless reduced motion is on.
 */
import { prefersReducedMotion } from './motion.js';

/** Also in the inline script of index.html and 404.html. */
const KEY = 'jbre:theme';
/** Slightly longer than the 0.3s fade in site.css, so it is never cut short. */
const FADE_MS = 350;
const BG = { light: '#ffffff', dark: '#111111' };
const root = document.documentElement;
const system = window.matchMedia('(prefers-color-scheme: dark)');
/** @type {HTMLButtonElement[]} */
let buttons = [];
let fadeTimer = 0;

/** @typedef {'auto' | 'light' | 'dark'} Choice */

/** @returns {Choice} */
const choice = () => {
  const chosen = root.dataset.theme;
  return chosen === 'light' || chosen === 'dark' ? chosen : 'auto';
};

/** What the device asks for right now. */
const device = () => (system.matches ? 'dark' : 'light');

/** Brings the buttons and the browser's toolbar colour in line with the choice. */
function sync() {
  const chosen = choice();
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.themeSet === chosen));
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    const own = meta.getAttribute('media')?.includes('dark') ? 'dark' : 'light';
    meta.setAttribute('content', BG[chosen === 'auto' ? own : chosen]);
  }
}

export function initTheme() {
  buttons = [...document.querySelectorAll('[data-theme-set]')].filter((el) => el instanceof HTMLButtonElement);
  for (const button of buttons) {
    button.closest('li')?.removeAttribute('hidden');
    button.addEventListener('click', () => {
      const next = button.dataset.themeSet;
      if ((next === 'auto' || next === 'light' || next === 'dark') && next !== choice()) setTheme(next);
    });
  }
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

/**
 * The T shortcut: switches between light and dark. Switching back to what the
 * device shows returns to Auto, so the page keeps following it.
 */
export function toggleTheme() {
  const chosen = choice();
  const next = (chosen === 'auto' ? device() : chosen) === 'dark' ? 'light' : 'dark';
  setTheme(next === device() ? 'auto' : next);
}

/** @param {Choice} next */
function setTheme(next) {
  if (!prefersReducedMotion()) {
    root.classList.add('is-theming');
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(() => root.classList.remove('is-theming'), FADE_MS);
  }
  if (next === 'auto') delete root.dataset.theme;
  else root.dataset.theme = next;
  try {
    if (next === 'auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  } catch {
    // Storage can be blocked; the choice still applies for this visit.
  }
  sync();
}
