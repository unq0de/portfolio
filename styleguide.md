# jbre.dev style guide

Reference for further work on jbre.dev. Every new project, section or change
should look as if it had always been part of the page.

This file is deliberately concrete so it also works as context for future
sessions: the idea, the tokens, the patterns and the rules.

> Version 3 (December 2026). Replaces the "Cross-Section" design (paper, ink
> and a red cut line), which read as AI-generated. That version is not in Git;
> the one before it, "Developer Terminal", is in commit `642b866`. An earlier
> draft of v3 had in-page project demos (an API replay and a cheatsheet
> search); they were removed as not worth the space.

---

## 1. The idea

**A developer's own homepage that responds when you use it.**

- It looks like a person made it: plain type, links that look like links, no
  decoration, very little text.
- The personality comes from a few precise, professional interactions, not
  from decoration or toys:
  - **The name** gets heavier near the cursor or a finger (Mona Sans's
    variable weight), with one sweep across it on load.
  - **Projects and stack are connected:** hovering or focusing a project
    lights up the technologies it uses; hovering a technology lights up the
    project that uses it.
  - Project rows respond as one link: background, cobalt name, the arrow moves.
  - **Live GitHub data** on each project: last update, stars, and the latest
    commit message, which fades in on hover.
  - **The email** reacts like the name, and clicking it copies it with a sweep.
  - **Keyboard shortcuts** (G, E, P, T, H) and an **Auto / Light / Dark** choice.
- Everything shown is real and public.
- **No header, no logo lockup.** A mark next to a handle in a top bar read as
  generic template design and was removed. The name is the header.

**Rule of thumb:** if a new element exists to look impressive rather than to
say or do something, leave it out.

### Things that make a page look AI-generated (avoid all of them)
- Cream or "paper" backgrounds with an orange or red accent.
- Tiny uppercase monospace labels with wide letter-spacing ("SECTION B").
- Numbered sections, "Fig." captions, fake technical metadata, depth gauges,
  crosshair or dot grids.
- Huge condensed headlines, pulsing status dots, gradients, glass, glow.
- Card grids with shadows, tag pills, decorative icons.
- Clever copy, "not X but Y" lines, and em dashes in every sentence.

---

## 2. Tokens

All in `assets/css/site.css`. Light and dark follow the device
(`prefers-color-scheme`) unless the visitor picks one (see `theme.js` below).

| Token       | Light     | Dark      | Use |
|-------------|-----------|-----------|-----|
| `--bg`      | `#FFFFFF` | `#111111` | page |
| `--surface` | `#F6F6F6` | `#1A1A1A` | project row on hover or when lit |
| `--text`    | `#111111` | `#EDEDED` | text (18.9:1 / 16.1:1) |
| `--muted`   | `#555555` | `#A3A3A3` | secondary text, section headings (7.5:1) |
| `--rule`    | `#E5E5E5` | `#2A2A2A` | hairlines between rows |
| `--field`   | `#858585` | `#757575` | button borders (≥3.5:1) |
| `--accent`  | `#2747D6` | `#8FA6FF` | the signature cobalt (7.1:1 / 8.2:1), see below |
| `--on-accent` | `#FFFFFF` | `#111111` | text and the J on an accent fill (7.1:1 / 8.2:1) |

That is the whole palette. Don't add a colour; if something needs emphasis,
use weight or position.

### The signature: cobalt, and the J icon
Cobalt is the site's one colour, and it is used **only** for:
- links and the focus ring;
- a project name and arrow on hover, and lit technologies in the stack;
- text selection (`::selection`: accent background, `--on-accent` text);
- the theme options you can switch to (Auto / Light / Dark).

Never for backgrounds, headings, borders or buttons. Its rarity is what makes it
read as a signature.

The **J** is the site's icon: the "J" of Mona Sans, traced as an outline, with
no box or colour behind it, so it looks like the name on the page.
- `favicon.svg`: weight 640 and drawn large (28 of 32 units), because a
  lighter J disappears at 16px. Transparent, `#111111`, and `#EDEDED` when
  the browser is dark (a `prefers-color-scheme` query inside the SVG).
- `apple-touch-icon.png` (180×180): weight 500 J in `#111111` on white.
- `og.png` (1200×630): "Jbre" at weight 400 like the page, the intro line,
  and jbre.dev in cobalt.
- It is not shown on the page itself.

If the J or the intro line changes, regenerate these together.

### Type
- **Mona Sans** (variable weight, self-hosted, SIL OFL) for everything.
  - Body: 17px (`1.0625rem`), line height 1.6.
  - Name (`h1`): `clamp(5.5rem, …, 13.5rem)`, weight 400 at rest, up to 900
    near the pointer, tight letter-spacing. The only display size on the page.
  - Intro line: up to 1.3125rem.
  - Section headings (`h2`): 1rem / 500, muted.
  - Project names: 1.25rem / 600.
  - Contact email: up to 2.75rem / 500.
- **System monospace** (`--mono`: `ui-monospace`, SF Mono, Cascadia Mono, …)
  only for real code.
- No uppercase, no letter-spacing tricks.

### Layout and space
- Content width `max-width: 64rem`, centred, `1.25rem` side padding.
- Top bar (mark + unq0de, GitHub · Email), then the hero. From 60rem up,
  Projects and Stack sit side by side (3 : 2), so lighting the stack from a
  project is visible; below that, everything is one column.
- Running text never gets wider than ~38rem.
- Sections are `clamp(4rem, …, 7rem)` apart.
- Links: underlined, 1px, offset 3px; 2px on hover. Project rows and the top
  bar links are the exceptions (whole-row hover state instead).
- No boxes, cards or shadows. Rows are separated by hairlines.

### Motion
- Reactive type: each letter eases toward its target weight every frame, and
  the loop stops when everything has settled. The name sweeps once on load,
  after the font has loaded; the email sweeps when it is copied.
- Hover states: 0.2s colour, background, opacity and a 3px arrow shift; the
  commit line fades in over 0.2s. Hovering never changes the layout.
- Theme change: the colour tokens fade (0.3s, via the temporary `.is-theming`
  class on `<html>`). They are registered with `@property`; animating them once
  on the root is far cheaper than a transition on every element.
- Toast: fades and rises 0.5rem over 0.2s.
- Under reduced motion: text is not split, nothing sweeps, the theme switches
  instantly and transitions are instant.

---

## 3. Page structure

`index.html`, top to bottom:

1. **Hero:** `h1` "Jbre" (reactive), the intro line (keep it verbatim), a
   "Now:" line, then a row: GitHub · Email · Shortcuts · Auto / Light / Dark.
   Shortcuts and the theme choice are hidden without JS; Shortcuts only
   shows on devices with a mouse. Every control on the page is text: no
   switches, icons or floating buttons.
2. **Projects** and **Stack** side by side:
   - Projects: a list of rows (see §4).
   - Stack: a `<dl>` with Backend, Mobile, Web, AI, Infra, taken from the public About-me README on GitHub (the source of
     truth for the stack and the "Now" line). Each technology is a
     `span[data-tech]`; a short muted `.stack__note` may follow.
3. **Contact:** one sentence, the email large (reactive, click to copy), and a
   note with a plain `mailto:` link.
4. **Footer:** "© year Jbre · Source of this site".
5. Outside the flow: the toast (`[data-toast]`, live region) and the
   shortcuts `<dialog>`.

`404.html` uses the same stylesheet: `h1` "Page not found", one sentence, a link home.

---

## 4. Patterns

### Project row
```html
<li>
  <a class="work__row" href="https://github.com/unq0de/…" data-work="python django …">
    <span class="work__head"><span class="work__name">Name</span><svg class="work__arrow" …/></span>
    <span class="work__desc">What it is, in one sentence.</span>
    <span class="work__tech">Python · Django REST Framework · …</span>
  </a>
</li>
```
- The whole row links to the repository.
- `data-work` lists the `data-tech` keys of the stack items the project
  really uses. A technology only gets the dotted "hover me" underline when
  some project lists it.

### Reactive type (`reactive.js`)
- Any `[data-reactive]` element: its text is split into `.r` spans by JS,
  so the HTML stays plain text (and a plain link for the email).
- `data-rest` / `data-peak` set the weights (name 400 → 900, email
  500 → 850); `data-sweep` runs one sweep after the font loads.
- The split waits for Mona Sans. Kerning is off in the `.r` spans and kept as
  a fixed `em` margin instead, because browsers switch it on and off as
  neighbouring weights change, which makes letters jump.
- Easing is time-based, so it looks the same at any refresh rate.
- Reach is 1.1 × the font size. `touch-action: pan-y` on the name, so a
  sideways drag plays with it and vertical swipes still scroll.
- Use it on at most these two elements. More would make it a gimmick.

### Live GitHub data (`github-live.js`)
- Rows carry `data-repo`. The module calls the public GitHub API from the
  visitor's browser: one request for the repos (stars), one per repo for the
  latest commit. Cached in `localStorage` for 30 minutes (anonymous limit
  is 60 requests an hour per visitor).
- Shows `Updated <relative time> · N stars` and `Latest commit: <first line>`
  (truncated at 90 characters, set with `textContent`). The commit line
  fades in beside the stats on hover/focus, cut to one line; on touch and
  narrow screens it is always shown in full below them.
- Any failure leaves the rows as they are, and is remembered for 10 minutes
  so a rate-limited visitor doesn't retry on every page load.

### Theme (`theme.js`)
- "Auto / Light / Dark" at the end of the links row: three buttons with
  `aria-pressed` in a group labelled "Theme". The active choice is bold text,
  the others are link-styled. (A toggle switch was tried and removed: it looked
  like a widget from another site.)
- Auto is the default and follows the device live, in CSS alone. Light or Dark
  overrides it; the choice is stored under `jbre:theme` and applied before
  paint by the inline script in `<head>` of both pages. Auto removes it again.
  Other open tabs follow it.
- T switches between light and dark; switching back to what the device shows
  returns to Auto.
- Tokens: light on `:root`, dark under `prefers-color-scheme: dark` unless
  `[data-theme="light"]`, and on `[data-theme="dark"]`. Keep both dark
  blocks identical.

### Shortcuts (`shortcuts.js`)
- G GitHub · E copy email · P projects · T theme · H the list (`?` also
  works but is never shown: it rendered poorly in the key caps).
- Never while typing or with Ctrl/Cmd/Alt. Can be switched off in the list
  (WCAG 2.1.4), which is remembered.

### Toast (`toast.js`)
- One line at the bottom centre, inverted colours, 2.4 s. It is the
  `role="status"` region, so screen readers hear it too.

### Stack links (`stack-links.js`)
- Project hover or focus → its technologies turn cobalt.
- Technology hover → matching projects get the lit background, others dim to
  40% opacity.
- The hint line is shown only on devices that can hover.

### Buttons
`.button`: text colour, 1px `--field` border, 4px radius, background `--bg`.
No filled or coloured buttons.

---

## 5. Content rules

- The site is in **English**. Plain sentences; few em dashes.
- **Keep it short.** Visitors skim: one sentence per project, no paragraphs.
  Let the interactions carry the personality, not the copy.
- **Only verifiable, public facts.** No invented years, clients, testimonials,
  metrics, awards or statistics. No personal details or photo (by choice).
- **Public projects only.** Descriptions say only what the repo shows.
- No placeholders, no emoji.

---

## 6. Technical setup

- Static HTML/CSS/JS, no framework, no build step. GitHub Pages publishes `main`
  ("Deploy from a branch"); `CNAME` (`jbre.dev`) stays in the root.
- CSS: `site.css` only, in cascade layers (`reset, base, components`).
- JS: ES modules with JSDoc types, checked by `tsc` (strict). `main.js` imports
  `reactive`, `theme`, `stack-links`, `github-live`, `clipboard`, `shortcuts`,
  `toast`, `meta`. The inline scripts in `<head>` are the theme bootstrap and an
  import map.
- Caching: GitHub Pages lets browsers keep files for 10 minutes, so a new page
  can meet an old module. When a module changes together with `index.html`,
  raise its `?v=` in the import map and its `modulepreload` link.
- `npm run check` = type-check + `scripts/verify.mjs`. Also runs in CI.
- Accessibility: skip link to the projects, one `h1`, labelled sections,
  visible focus ring, a live region for the toast, a modal `<dialog>` for
  the shortcuts. Keyboard focus on a
  project lights the stack just like hover.

---

## 7. Checklists

**Adding a project**
- [ ] Public repo; description only from what the repo shows
- [ ] A `.work__row` with one sentence and a tech line
- [ ] `data-work` matches the stack keys it really uses; add missing technologies to the stack
- [ ] Works without JS; checked in light and dark, 320px to desktop

**Changing anything**
- [ ] No new colours, fonts or decoration (see §1); cobalt only where §2 allows it
- [ ] Copy reads like a person wrote it
- [ ] `npm run check` passes
