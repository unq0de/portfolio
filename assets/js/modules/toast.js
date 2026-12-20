// @ts-check
/**
 * A short message at the bottom of the screen, e.g. "Copied …". The element
 * is a polite live region, so screen readers announce the text too.
 */
const SHOW_MS = 2400;
let timer = 0;

/** @param {string} text */
export function showToast(text) {
  const toast = document.querySelector('[data-toast]');
  if (!(toast instanceof HTMLElement)) return;
  toast.textContent = text;
  toast.classList.add('is-on');
  window.clearTimeout(timer);
  timer = window.setTimeout(() => toast.classList.remove('is-on'), SHOW_MS);
}
