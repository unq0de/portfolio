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
import { onMotionChange, prefersReducedMotion } from './motion.js';

/** How far the influence reaches, as a multiple of the font size. */
const REACH = 1.1;
/** Time constant of the easing in ms; the same speed at any refresh rate. */
const EASE_MS = 95;
/** Longest step per frame, so a hitch or a hidden tab pauses the motion instead of skipping it. */
const MAX_STEP_MS = 34;
const SWEEP_MS = 1400;

/**
 * @typedef {object} Item
 * @property {HTMLElement} el
 * @property {HTMLElement[]} letters
 * @property {number[]} weight
 * @property {number} rest
 * @property {number} peak
 * @property {number} sweep  Elapsed ms of the running sweep, or -1.
 */

/** @type {Item[]} */
const items = [];
/** @type {{ x: number, y: number } | null} */
let pointer = null;
let frame = 0;
/** Timestamp of the previous frame, or 0 when the loop was idle. */
let last = 0;

/** @param {number} t */
const smooth = (t) => t * t * (3 - 2 * t);

export function initReactive() {
  const elements = [...document.querySelectorAll('[data-reactive]')].filter((el) => el instanceof HTMLElement);
  if (!elements.length) return;

  // Wait for the real font: the split measures its kerning, and the sweep
  // shouldn't run on the fallback. If it fails to load, carry on without it.
  const begin = () => {
    void document.fonts.load('400 1em "Mona Sans"').catch(() => []).then(() => start(elements));
  };
  onMotionChange(() => {
    if (prefersReducedMotion()) settle();
    else begin();
  });
  if (!prefersReducedMotion()) begin();
}

/** Stops all motion and puts every letter back at its resting weight. */
function settle() {
  cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
  pointer = null;
  for (const item of items) {
    item.sweep = -1;
    item.weight.fill(item.rest);
    for (const letter of item.letters) letter.style.setProperty('--w', String(item.rest));
  }
}

/** @param {HTMLElement[]} elements */
function start(elements) {
  // Already running, or motion was turned off while the font loaded.
  if (items.length || prefersReducedMotion()) return;
  for (const el of elements) {
    const rest = Number(el.dataset.rest ?? 400);
    const letters = split(el, rest);
    items.push({
      el, letters, weight: letters.map(() => rest), rest,
      peak: Number(el.dataset.peak ?? 900),
      sweep: el.hasAttribute('data-sweep') ? 0 : -1,
    });
  }

  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('pointerdown', follow, { passive: true });
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  document.documentElement.addEventListener('pointerleave', release);
  window.addEventListener('scroll', wake, { passive: true });
  wake();
}

/**
 * Runs one sweep of weight across an element, left to right.
 * @param {Element} el
 */
export function sweep(el) {
  const item = items.find((candidate) => candidate.el === el);
  if (!item || prefersReducedMotion()) return;
  item.sweep = 0;
  wake();
}

/**
 * Replaces an element's text with one span per character.
 *
 * Browsers only kern across spans while their weights are equal, so letters
 * would jump whenever neighbours meet or part. Kerning is therefore off in the
 * split text (site.css) and its resting value is kept as a fixed margin.
 * @param {HTMLElement} el
 * @param {number} rest
 * @returns {HTMLElement[]}
 */
function split(el, rest) {
  const text = el.textContent ?? '';
  const size = parseFloat(getComputedStyle(el).fontSize);
  el.textContent = text;
  const node = el.firstChild;
  const range = document.createRange();
  let offset = 0;
  const kerned = [...text].map((character) => {
    if (node) {
      range.setStart(node, offset);
      range.setEnd(node, offset += character.length);
    }
    return range.getBoundingClientRect();
  });

  el.textContent = '';
  const letters = [...text].map((character) => {
    const span = document.createElement('span');
    span.className = 'r';
    span.textContent = character;
    span.style.setProperty('--w', String(rest));
    el.append(span);
    return span;
  });

  const plain = letters.map((letter) => letter.getBoundingClientRect());
  letters.forEach((letter, i) => {
    // Nothing to compare for the first letter, or across a line break.
    if (!i || kerned[i].left <= kerned[i - 1].left || plain[i].left <= plain[i - 1].left) return;
    const kern = (kerned[i].left - kerned[i - 1].left) - (plain[i].left - plain[i - 1].left);
    letter.style.marginLeft = `${(kern / size).toFixed(4)}em`;
  });
  return letters;
}

/**
 * Where a running sweep is now: it crosses the letters themselves, not the
 * element's box, which can be much wider than the word.
 * @param {Item} item
 * @param {DOMRect[]} rects
 * @param {number} reach
 */
function sweepPoint(item, rects, reach) {
  if (item.sweep < 0 || !rects.length) return null;
  const left = Math.min(...rects.map((r) => r.left)) - reach;
  const right = Math.max(...rects.map((r) => r.right)) + reach;
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return { x: left + (right - left) * smooth(item.sweep / SWEEP_MS), y: (top + bottom) / 2 };
}

/** @param {number} now */
function tick(now) {
  const step = last ? Math.min(now - last, MAX_STEP_MS) : 0;
  const ease = 1 - Math.exp(-step / EASE_MS);
  last = now;

  // Read every position first and write afterwards: one layout per frame.
  const measured = items.map((item) => ({
    reach: parseFloat(getComputedStyle(item.el).fontSize) * REACH,
    rects: item.letters.map((letter) => letter.getBoundingClientRect()),
  }));

  let moving = false;
  items.forEach((item, n) => {
    const { reach, rects } = measured[n];
    if (item.sweep >= 0) {
      item.sweep += step;
      if (item.sweep >= SWEEP_MS) item.sweep = -1;
      else moving = true;
    }
    // The pointer keeps working during a sweep; the stronger one wins.
    const sources = [sweepPoint(item, rects, reach), pointer];
    item.letters.forEach((letter, i) => {
      const r = rects[i];
      let influence = 0;
      for (const from of sources) {
        if (!from) continue;
        const distance = Math.hypot(from.x - (r.left + r.width / 2), from.y - (r.top + r.height / 2));
        influence = Math.max(influence, smooth(Math.max(0, 1 - distance / reach)));
      }
      const target = item.rest + (item.peak - item.rest) * influence;
      const before = item.weight[i];
      if (before === target) return;
      const next = before + (target - before) * ease;
      item.weight[i] = Math.abs(target - next) < 0.5 ? target : next;
      if (item.weight[i] !== target) moving = true;
      letter.style.setProperty('--w', item.weight[i].toFixed(1));
    });
  });

  frame = moving ? requestAnimationFrame(tick) : 0;
  if (!frame) last = 0;
}

function wake() {
  if (!frame && !prefersReducedMotion()) frame = requestAnimationFrame(tick);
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
