// @ts-check
/** Motion preference, read live so a change in the OS setting applies immediately. */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** @returns {boolean} */
export const prefersReducedMotion = () => reducedMotion.matches;
