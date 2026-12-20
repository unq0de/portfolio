// Static checks for the published site. Zero dependencies: `npm run verify`.
//
// What it guards: the custom domain, page metadata, every local reference
// (href, src, srcset, CSS url(), JS imports, #fragments), safe external links,
// and leftovers that must never ship (localhost, TODOs, placeholder text).

import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jbre.dev';

/** Paths that are never published (mirrors `exclude` in _config.yml). */
const UNPUBLISHED = new Set([
  '.git', '.github', 'node_modules', 'scripts', 'README.md', 'styleguide.md', 'index2.html',
  'package.json', 'package-lock.json', 'tsconfig.json', '_config.yml', '.gitignore',
]);
const PAGES = ['index.html', '404.html'];

/** @type {string[]} */ const errors = [];
/** @type {string[]} */ const notes = [];
const fail = (/** @type {string} */ msg) => errors.push(msg);

/** @param {string} dir @returns {Promise<string[]>} */
async function walk(dir) {
  /** @type {string[]} */ const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (dir === root && UNPUBLISHED.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const rel = (/** @type {string} */ p) => relative(root, p).split(sep).join('/');

/** Resolve a local URL against the file it appears in. Returns null for external URLs. */
function localTarget(/** @type {string} */ url, /** @type {string} */ fromFile) {
  if (/^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(url) || url.startsWith('//')) return null;
  const clean = url.split('#')[0].split('?')[0];
  if (!clean) return null;
  let target = clean.startsWith('/') ? join(root, clean) : resolve(dirname(fromFile), clean);
  if (clean.endsWith('/')) target = join(target, 'index.html');
  return target;
}

function checkExists(/** @type {string} */ url, /** @type {string} */ fromFile, /** @type {string} */ what) {
  const target = localTarget(url, fromFile);
  if (!target) return;
  if (!target.startsWith(root)) return fail(`${rel(fromFile)}: ${what} "${url}" points outside the site`);
  const top = rel(target).split('/')[0];
  if (UNPUBLISHED.has(top)) return fail(`${rel(fromFile)}: ${what} "${url}" points at an unpublished file`);
  if (!existsSync(target)) fail(`${rel(fromFile)}: ${what} "${url}" does not exist`);
}

// --- Domain ---------------------------------------------------------------
const cname = existsSync(join(root, 'CNAME')) ? (await readFile(join(root, 'CNAME'), 'utf8')).trim() : '';
if (cname !== 'jbre.dev') fail(`CNAME must contain "jbre.dev" (found "${cname}")`);
if (existsSync(join(root, '.nojekyll'))) notes.push('.nojekyll present: _config.yml exclusions will be ignored');

// --- Pages ----------------------------------------------------------------
for (const page of PAGES) {
  const file = join(root, page);
  if (!existsSync(file)) { fail(`${page} is missing`); continue; }
  const html = await readFile(file, 'utf8');
  const need = (/** @type {RegExp} */ re, /** @type {string} */ label) => { if (!re.test(html)) fail(`${page}: missing ${label}`); };

  need(/^<!DOCTYPE html>/i, 'doctype');
  need(/<html[^>]+lang="en"/, 'lang attribute');
  need(/<meta charset="utf-8">/i, 'charset');
  need(/<meta name="viewport"[^>]+width=device-width/, 'viewport');
  need(/<title>[^<]{10,}<\/title>/, 'title');
  need(/<meta name="description" content="[^"]{50,}"/, 'meta description');
  need(/<link rel="icon"/, 'favicon');
  need(/<h1\b/, 'h1');
  if ((html.match(/<h1\b/g) || []).length > 1) fail(`${page}: more than one h1`);

  if (page === 'index.html') {
    need(new RegExp(`<link rel="canonical" href="${SITE}/">`), 'canonical');
    for (const prop of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) need(new RegExp(`property="${prop}"`), prop);
    need(/name="twitter:card"/, 'twitter:card');
    need(/<script type="application\/ld\+json">/, 'structured data');
    const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (ld) { try { JSON.parse(ld[1]); } catch { fail(`${page}: JSON-LD does not parse`); } }
    const og = html.match(/property="og:image" content="([^"]+)"/);
    if (og) {
      if (!og[1].startsWith(`${SITE}/`)) fail(`${page}: og:image must be an absolute ${SITE} URL`);
      else checkExists(og[1].slice(SITE.length), file, 'og:image');
    }
  } else {
    need(/<meta name="robots" content="noindex">/, 'noindex on error page');
    if (/<a[^>]+href="(?!\/|https?:|mailto:|#)[^"]+"/.test(html)) fail(`${page}: links must be root-relative (served at any path)`);
    if (/<(link|script)[^>]+(href|src)="(?!\/|https?:)[^"]+"/.test(html)) fail(`${page}: assets must be root-relative (served at any path)`);
  }

  // Ids and fragments.
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const idList = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(idList.filter((id, i) => idList.indexOf(id) !== i))) fail(`${page}: duplicate id "${id}"`);
  for (const [, frag] of html.matchAll(/href="#([^"]*)"/g)) if (frag && !ids.has(frag)) fail(`${page}: link to missing #${frag}`);
  for (const [, frag] of html.matchAll(/href="\/#([^"]+)"/g)) {
    const home = await readFile(join(root, 'index.html'), 'utf8');
    if (!home.includes(`id="${frag}"`)) fail(`${page}: link to missing /#${frag}`);
  }
  for (const [, ref] of html.matchAll(/(?:aria-labelledby|aria-controls|aria-describedby)="([^"]+)"/g)) {
    for (const id of ref.split(/\s+/)) if (!ids.has(id)) fail(`${page}: ARIA reference to missing id "${id}"`);
  }

  // Local references.
  for (const [, attr, url] of html.matchAll(/\s(href|src)="([^"]+)"/g)) {
    if (attr === 'href' && url.startsWith('url(')) continue;
    checkExists(url, file, attr);
  }
  for (const [, set] of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const part of set.split(',')) checkExists(part.trim().split(/\s+/)[0], file, 'srcset');
  }

  // External links opened in a new tab must not leak window.opener.
  for (const [tag] of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
    if (!/rel="[^"]*noopener/.test(tag)) fail(`${page}: target=_blank without rel=noopener: ${tag.slice(0, 80)}`);
  }
  // Images need alt text.
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(tag)) fail(`${page}: <img> without alt`);
}

// --- Stylesheets and scripts ------------------------------------------------
const published = await walk(root);
for (const file of published) {
  const ext = extname(file);
  if (ext === '.css') {
    const css = await readFile(file, 'utf8');
    for (const [, , raw] of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
      if (raw.startsWith('data:') || raw.startsWith('#')) continue;
      checkExists(raw, file, 'url()');
    }
  }
  if (ext === '.js' || ext === '.mjs') {
    const js = await readFile(file, 'utf8');
    for (const [, spec] of js.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      if (!spec) continue;
      if (!spec.startsWith('.') && !spec.startsWith('/')) { fail(`${rel(file)}: bare import "${spec}" cannot load without a bundler`); continue; }
      checkExists(spec, file, 'import');
    }
    // Data the page loads at runtime, e.g. const DATA_URL = '/assets/data/x.json' or fetch('/x').
    for (const [, url] of js.matchAll(/['"`](\/assets\/[^'"`\s]+)['"`]|fetch\(\s*['"`](\/[^'"`]+)['"`]/g)) {
      if (url) checkExists(url, file, 'runtime URL');
    }
  }
  if (ext === '.json') {
    try { JSON.parse(await readFile(file, 'utf8')); } catch (error) { fail(`${rel(file)}: invalid JSON (${/** @type {Error} */ (error).message})`); }
  }
}

// --- Things that must never ship ---------------------------------------------
const TEXT = new Set(['.html', '.css', '.js', '.mjs', '.svg', '.txt', '.xml', '.json', '.webmanifest']);
const FORBIDDEN = [
  [/\blocalhost\b|127\.0\.0\.1|0\.0\.0\.0/, 'local address'],
  [/\b(TODO|FIXME|XXX)\b/, 'unfinished-work marker'],
  [/lorem ipsum|placeholder text|your name here|example\.com/i, 'placeholder content'],
  [/\bconsole\.(log|debug)\(/, 'debug logging'],
  [/\bdebugger\b/, 'debugger statement'],
  [/(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{8,}/i, 'possible secret'],
];
let bytes = 0;
/** @type {Record<string, number>} */ const byType = {};
for (const file of published) {
  const size = (await stat(file)).size;
  bytes += size;
  const ext = extname(file) || '(none)';
  byType[ext] = (byType[ext] || 0) + size;
  // Licence texts and data copied from other repos (assets/data) are quoted, not authored here.
  if (!TEXT.has(extname(file)) || /OFL-.*\.txt$/.test(file) || rel(file).startsWith('assets/data/')) continue;
  const text = await readFile(file, 'utf8');
  for (const [re, label] of FORBIDDEN) if (/** @type {RegExp} */ (re).test(text)) fail(`${rel(file)}: contains ${label}`);
}

// --- Crawling -----------------------------------------------------------------
const robots = existsSync(join(root, 'robots.txt')) ? await readFile(join(root, 'robots.txt'), 'utf8') : '';
if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) fail('robots.txt must reference the sitemap');
const sitemap = existsSync(join(root, 'sitemap.xml')) ? await readFile(join(root, 'sitemap.xml'), 'utf8') : '';
if (!sitemap.includes(`<loc>${SITE}/</loc>`)) fail('sitemap.xml must list the home page');

// --- Report -----------------------------------------------------------------------
const kb = (/** @type {number} */ n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`Checked ${published.length} published files (${kb(bytes)}):`);
for (const [ext, size] of Object.entries(byType).sort((a, b) => b[1] - a[1])) console.log(`  ${ext.padEnd(8)} ${kb(size)}`);
for (const note of notes) console.log(`note: ${note}`);
if (errors.length) {
  console.error(`\n${errors.length} problem${errors.length === 1 ? '' : 's'}:`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('\n✓ All checks passed.');
