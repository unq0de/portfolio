// @ts-check
/**
 * Clicking the big email address copies it (a modified click, e.g. Ctrl or
 * middle click, still opens the mail app, and the note below the address
 * offers a plain mailto link). Without JavaScript it is an ordinary mailto
 * link. The address is assembled from data attributes so proxy-side email
 * obfuscation can't rewrite what gets copied.
 */
import { showToast } from './toast.js';
import { sweep } from './reactive.js';

/** @type {HTMLAnchorElement | null} */
let link = null;
let address = '';

export function initClipboard() {
  const found = document.querySelector('[data-copy-email]');
  if (!(found instanceof HTMLAnchorElement)) return;
  link = found;
  address = `${link.dataset.copyUser ?? ''}@${link.dataset.copyDomain ?? ''}`;

  const note = document.querySelector('[data-copy-note]');
  if (note instanceof HTMLElement) note.hidden = false;

  link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void copyEmail();
  });
}

/** Copies the address and confirms it. Also used by the E shortcut. */
export async function copyEmail() {
  if (!address) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(address);
    ok = true;
  } catch {
    ok = legacyCopy(address);
  }
  showToast(ok ? `Copied ${address}` : `Copy failed. The address is ${address}.`);
  if (ok && link) sweep(link);
}

/**
 * Fallback for browsers or contexts without the async Clipboard API.
 * @param {string} text
 * @returns {boolean}
 */
function legacyCopy(text) {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.append(field);
  field.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  field.remove();
  return ok;
}
