// @ts-check
/**
 * Type that responds to the pointer. Every [data-reactive] element is split
 * into one span per letter, and each letter's weight follows how close the
 * cursor (or a finger) is, using Mona Sans's variable weight axis.
 *
 * - data-rest / data-peak: weights at rest and right under the pointer.
 * - data-sweep: run one sweep across the element once the font has loaded.
 * - sweep(el): run a sweep on demand (the email does this when copied).
 *
 * Without JavaScript, or with reduced motion, the text stays as it is.
 */
import { prefersReducedMotion } from './motion.js';

/** How far the influence reaches, as a multiple of the font size. */
const REACH = 1.1;
/** Fraction of the remaining distance each letter moves per frame. */
const EASE = 0.16;
const SWEEP_MS = 1400;

/**
 * @typedef {object} Item
 * @property {HTMLElement} el
 * @property {HTMLElement[]} letters
 * @property {number[]} weight
 * @property {number} rest
 * @property {number} peak
 * @property {number} sweepStart
 */

/** @type {Item[]} */
const items = [];
/** @type {{ x: number, y: number } | null} */
let pointer = null;
let frame = 0;

/** @param {number} t */
const smooth = (t) => t * t * (3 - 2 * t);

export function initReactive() {
  if (prefersReducedMotion()) return;
  for (const el of document.querySelectorAll('[data-reactive]')) {
    if (!(el instanceof HTMLElement)) continue;
    const rest = Number(el.dataset.rest ?? 400);
    const letters = split(el);
    letters.forEach((letter) => letter.style.setProperty('--w', String(rest)));
    items.push({ el, letters, weight: letters.map(() => rest), rest, peak: Number(el.dataset.peak ?? 900), sweepStart: 0 });
  }
  if (!items.length) return;

  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('pointerdown', follow, { passive: true });
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.documentElement.addEventListener('pointerleave', release);
  window.addEventListener('scroll', wake, { passive: true });

  // Wait for the real font, so the sweep doesn't run on the fallback.
  document.fonts.ready.then(() => {
    for (const item of items) if (item.el.hasAttribute('data-sweep')) item.sweepStart = performance.now();
    wake();
  });
}

/**
 * Runs one sweep of weight across an element, left to right.
 * @param {Element} el
 */
export function sweep(el) {
  const item = items.find((candidate) => candidate.el === el);
  if (!item) return;
  item.sweepStart = performance.now();
  wake();
}

/**
 * Replaces an element's text with one span per character.
 * @param {HTMLElement} el
 * @returns {HTMLElement[]}
 */
function split(el) {
  const text = el.textContent ?? '';
  el.textContent = '';
  return [...text].map((character) => {
    const span = document.createElement('span');
    span.className = 'r';
    span.textContent = character;
    el.append(span);
    return span;
  });
}

/**
 * Where the influence on an item comes from: the real pointer or a sweep.
 * @param {Item} item
 */
function source(item) {
  if (item.sweepStart) {
    const progress = (performance.now() - item.sweepStart) / SWEEP_MS;
    if (progress >= 1) item.sweepStart = 0;
    else {
      const box = item.el.getBoundingClientRect();
      const reach = box.height;
      return { x: box.left - reach + (box.width + 2 * reach) * smooth(progress), y: box.top + box.height / 2 };
    }
  }
  return pointer;
}

function tick() {
  let moving = false;
  for (const item of items) {
    const from = source(item);
    if (item.sweepStart) moving = true;
    const reach = parseFloat(getComputedStyle(item.el).fontSize) * REACH;
    const box = item.el.getBoundingClientRect();
    // Skip the per-letter work when the pointer is nowhere near.
    const near = from && from.x > box.left - reach && from.x < box.right + reach && from.y > box.top - reach && from.y < box.bottom + reach;
    item.letters.forEach((letter, i) => {
      let target = item.rest;
      if (near && from) {
        const r = letter.getBoundingClientRect();
        const distance = Math.hypot(from.x - (r.left + r.width / 2), from.y - (r.top + r.height / 2));
        target = item.rest + (item.peak - item.rest) * smooth(Math.max(0, 1 - distance / reach));
      }
      const next = item.weight[i] + (target - item.weight[i]) * EASE;
      item.weight[i] = Math.abs(target - next) < 0.5 ? target : next;
      if (item.weight[i] !== target) moving = true;
      letter.style.setProperty('--w', item.weight[i].toFixed(1));
    });
  }
  frame = moving ? requestAnimationFrame(tick) : 0;
}

function wake() {
  if (!frame) frame = requestAnimationFrame(tick);
}

/** @param {PointerEvent} event */
function follow(event) {
  pointer = { x: event.clientX, y: event.clientY };
  wake();
}

/** @param {PointerEvent} event */
function release(event) {
  if (event.type === 'pointerup' && event.pointerType === 'mouse') return;
  pointer = null;
  wake();
}
