// @ts-check
/**
 * Single-key shortcuts: G opens GitHub, E copies the email, P jumps to the
 * projects, T switches the theme, H lists them (? works too, unadvertised).
 * They never fire while typing or with Ctrl/Cmd/Alt held, and can be switched
 * off in the list (WCAG 2.1.4), which is remembered.
 */
import { prefersReducedMotion } from './motion.js';
import { copyEmail } from './clipboard.js';
import { toggleTheme } from './theme.js';

const GITHUB = 'https://github.com/unq0de';
const OFF_KEY = 'jbre:shortcuts-off';

export function initShortcuts() {
  const dialog = document.querySelector('[data-shortcuts]');
  if (!(dialog instanceof HTMLDialogElement)) return;

  let enabled = true;
  try {
    enabled = localStorage.getItem(OFF_KEY) !== '1';
  } catch {
    // Storage blocked: shortcuts stay on.
  }
  const toggle = dialog.querySelector('[data-shortcuts-enabled]');
  if (toggle instanceof HTMLInputElement) {
    toggle.checked = enabled;
    toggle.addEventListener('change', () => {
      enabled = toggle.checked;
      try {
        if (enabled) localStorage.removeItem(OFF_KEY);
        else localStorage.setItem(OFF_KEY, '1');
      } catch {
        // Not remembered, but applies for this visit.
      }
    });
  }

  // The visible entry point only makes sense with a keyboard and mouse.
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const opener of document.querySelectorAll('[data-shortcuts-open]')) {
      opener.closest('li')?.removeAttribute('hidden');
      opener.addEventListener('click', () => dialog.showModal());
    }
  }

  /** @type {Record<string, () => void>} */
  const actions = {
    g: () => { window.location.href = GITHUB; },
    e: () => { void copyEmail(); },
    p: () => {
      const projects = document.getElementById('projects');
      projects?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      projects?.focus({ preventScroll: true });
    },
    t: toggleTheme,
  };

  document.addEventListener('keydown', (event) => {
    // A held key repeats; only the first press counts.
    if (event.repeat || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input:not([type="checkbox"]), textarea, select'))) return;

    if (event.key.toLowerCase() === 'h' || event.key === '?') {
      if (!enabled) return;
      event.preventDefault();
      if (dialog.open) dialog.close();
      else dialog.showModal();
      return;
    }
    const action = actions[event.key.toLowerCase()];
    if (!action || !enabled) return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    action();
  });
}
