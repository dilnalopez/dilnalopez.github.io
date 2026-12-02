# AleixFerre.github.io

User site for GitHub Pages, at **https://projects.aleixferre.com/**.

It does two things:

- **Gives every project with Pages in this account the domain
  `projects.aleixferre.com`**: a repo `foo` is served at
  `https://projects.aleixferre.com/foo/`, and `aleixferre.github.io/foo/`
  redirects there. Repos with their own custom domain (e.g. `newtab`,
  `totfet-web`) keep it.
- **Hosts the projects index** at the root: one card per live project, with a
  screenshot, its description, language and creation date, plus search and
  sorting by creation date (newest or oldest first).

## How the index is built

An [Astro](https://astro.build) site fed by a crawler:

```
scripts/crawl.mjs        lists the repos, visits each site, screenshots it
  → src/data/projects.json   (git-ignored, rewritten on every build)
  → public/thumbs/*.jpg      (git-ignored)
src/pages/index.astro    the page: Layout + Toolbar + one ProjectCard per project
src/pages/projects.json.ts   the same data at /projects.json
src/lib/projects.ts      Project type, loading and display helpers
src/components/          ProjectCard.astro, Toolbar.astro (search, sort)
src/layouts/Layout.astro head, self-hosted fonts, tokens shared with the main site
overrides/               hand-picked thumbnails (see below)
```

The crawler lists the account's repos with Pages (skipping this one and the
main site, [www.aleixferre.com](https://github.com/AleixFerre/www.aleixferre.com)),
opens each site in headless Chromium through `aleixferre.github.io/<repo>/`
(GitHub's redirect tells where it really lives), leaves out the ones that
don't load and screenshots the rest.

`.github/workflows/deploy.yml` runs `bun run build` (crawl, then `astro build`)
on every push to `main`, every day at 05:23 UTC and by hand (Actions → Build
projects index → Run workflow), and publishes `dist/` on Pages. Pull requests
build too, to check the change, but never deploy. A new project appears on its
own the day after its Pages site goes live, or right away with a manual run.

> GitHub pauses scheduled workflows in repos with no activity for 60 days. If
> the index stops refreshing, re-enable the workflow from the Actions tab.

## Run it locally

```bash
bun install
bun run browsers                  # or set CHROME_PATH to a local Chrome
bun run crawl                     # GITHUB_TOKEN optional: raises the API rate limit
bun run dev                       # http://localhost:4321
```

`bun run build` does both steps for production; `bun run build:site` rebuilds
the site from the data already crawled; `bun run check` type-checks.

To change how a project looks on its card, edit that repo on GitHub: the
**description** is used first (then the page's own meta description), and the
page's `<title>` names the card when it is short (else the repo name).

### Custom thumbnails

When the automatic screenshot doesn't show a project well (a login screen, an
empty state), drop an image in `overrides/` named after the repo in lower
case: `overrides/<repo>.png` (or `.jpg`, `.jpeg`, `.webp`). Any shape works:
it is fitted whole in the card over a blurred copy of itself, so phone
screenshots aren't cropped. Today: `totfet-web`, `advent-of-code-2026` and
`gantt-editor`.
