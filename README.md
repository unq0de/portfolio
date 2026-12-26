# jbre.dev

Portfolio of Jbre (unq0de), a fullstack and app developer. It is live at [jbre.dev](https://jbre.dev).

It is a plain homepage with a few interactions: the name and the email get heavier near the cursor, hovering a project lights up the technologies it uses, each project shows live data from GitHub, there are keyboard shortcuts (press H), and an Auto / Light / Dark choice (Auto follows the device).

The live data comes from the public GitHub API, called from the visitor's browser and cached for 30 minutes. No token, no server.

The site is a static page made of hand-written HTML, CSS and JavaScript modules. It has no framework, no build step and no runtime dependencies. GitHub Pages publishes the `main` branch as it is.

## Run locally

Requires Node.js 20 or newer.

```sh
npm install      # installs TypeScript, used only for type-checking
npm run dev      # http://127.0.0.1:4321
npm run check    # type-check the JS, then verify the site
```

`npm run dev` starts a small server with no dependencies (`scripts/serve.mjs`). It serves the site the way GitHub Pages does, including the `404.html` fallback. Set `PORT` or `HOST` to change where it listens.

`npm run check` runs `tsc` over the JSDoc-typed modules and then `scripts/verify.mjs`. The verifier checks the CNAME, the page metadata, every local `href`, `src`, CSS `url()` and JS import and runtime data URL, all `#fragment` and ARIA references, and `rel="noopener"` on new-tab links. It also checks that every JSON file parses, and fails if a published file contains a localhost address, a TODO marker or placeholder text. CI runs the same command on every push and pull request (`.github/workflows/check.yml`).

## Structure

```
index.html            the page: name and links, projects and stack, contact
404.html              error page served by GitHub Pages
CNAME                 custom domain: jbre.dev
favicon.svg, robots.txt, sitemap.xml
assets/
  css/site.css        all styles: tokens (light and dark), type, layout
  js/main.js          entry point; reactive, theme, stack-links, github-live,
                      clipboard, shortcuts, toast and meta in js/modules/
  fonts/              Mona Sans (WOFF2, SIL OFL)
  img/                og.png (social preview), apple-touch-icon.png
scripts/              serve.mjs, verify.mjs (development only, not published)
_config.yml           keeps development files out of the published site
styleguide.md         design system and content rules
```

## Deploy

GitHub Pages uses **Deploy from a branch** on `main` (root), so publishing means merging into `main`:

1. Run `npm run check`.
2. Merge the working branch into `main` and push.
3. Pages rebuilds automatically. `CNAME` keeps the `jbre.dev` domain.

`_config.yml` lists the files Jekyll leaves out of the build, such as `package.json`, `scripts/` and the docs. Do not add a `.nojekyll` file: it would switch Jekyll off and publish those files too.

## Fonts

[Mona Sans](https://github.com/github/mona-sans) is self-hosted under the SIL Open Font License; the licence text is in `assets/fonts/`. Code and commands use the system's own monospace font, so no second font is downloaded. The "J" in the favicon and the touch icon is an outline traced from Mona Sans, without a background, to match the name on the page.
