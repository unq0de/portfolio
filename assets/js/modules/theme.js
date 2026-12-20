// @ts-check
/**
 * Light/dark choice. The page follows the device until the visitor picks a
 * theme; the choice is stored and applied before first paint by the inline
 * script in <head>. The control is plain text in the links row, "Light / Dark":
 * two buttons with aria-pressed, the active one shown as bold text and the
 * other as a link. While switching, every colour fades over 0.3s, unless
 * reduced motion is on.
 */
import { prefersReducedMotion } from './motion.js';

const KEY = 'theme';
const FADE_MS = 300;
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
    if (root.dataset.theme) meta.setAttribute('content', BG[theme]);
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
