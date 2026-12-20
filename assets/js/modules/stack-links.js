// @ts-check
/**
 * Connects the projects and the stack. Hovering or focusing a project lights
 * up the technologies it uses; hovering a technology that a project uses
 * lights up that project and dims the others. Purely an enhancement: the same
 * information is in each project's tech line.
 */

export function initStackLinks() {
  const rows = [...document.querySelectorAll('[data-work]')].filter((el) => el instanceof HTMLElement);
  const techs = [...document.querySelectorAll('[data-tech]')].filter((el) => el instanceof HTMLElement);
  if (!rows.length || !techs.length) return;

  /** @param {HTMLElement} row */
  const usedBy = (row) => (row.dataset.work ?? '').split(/\s+/).filter(Boolean);
  const used = new Set(rows.flatMap(usedBy));

  const reset = () => {
    for (const el of [...rows, ...techs]) el.classList.remove('is-lit', 'is-dim');
  };

  for (const row of rows) {
    const light = () => {
      reset();
      const set = new Set(usedBy(row));
      for (const tech of techs) tech.classList.toggle('is-lit', set.has(tech.dataset.tech ?? ''));
    };
    row.addEventListener('pointerenter', light);
    row.addEventListener('focus', light);
    row.addEventListener('pointerleave', reset);
    row.addEventListener('blur', reset);
  }

  for (const tech of techs) {
    const key = tech.dataset.tech ?? '';
    if (!used.has(key)) continue;
    tech.classList.add('has-work');
    tech.addEventListener('pointerenter', () => {
      reset();
      tech.classList.add('is-lit');
      for (const row of rows) {
        const hit = usedBy(row).includes(key);
        row.classList.toggle('is-lit', hit);
        row.classList.toggle('is-dim', !hit);
      }
    });
    tech.addEventListener('pointerleave', reset);
  }

  const hint = document.querySelector('[data-stack-hint]');
  if (hint instanceof HTMLElement && window.matchMedia('(hover: hover)').matches) hint.hidden = false;
}
