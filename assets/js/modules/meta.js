// @ts-check
/** Keeps the footer year current. */
export function initMeta() {
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
}
