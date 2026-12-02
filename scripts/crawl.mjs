/**
 * Collects the data the Astro site renders: `src/data/projects.json` and one
 * thumbnail per project in `public/thumbs/`. Runs before `astro build`.
 *
 * 1. Lists every repo with GitHub Pages (except this one and the main site).
 * 2. Opens each site through aleixferre.github.io/<repo>/, which GitHub
 *    redirects to wherever it really lives (projects.aleixferre.com/<repo>/
 *    or the repo's own domain). Sites that don't load are left out.
 * 3. Screenshots each one (or frames its image from `overrides/`) and reads
 *    its <title> and description.
 *
 * Env: GITHUB_TOKEN (optional, raises the API rate limit), CHROME_PATH
 * (optional, a local Chrome instead of Playwright's Chromium).
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { chromium } from "playwright";

const OWNER = "AleixFerre";
/** Repos with Pages that are not projects: this index and the main site. */
const SKIP = new Set([`${OWNER}.github.io`, "www.aleixferre.com"].map((name) => name.toLowerCase()));
const DATA = "src/data/projects.json";
const THUMBS = "public/thumbs";
const CONCURRENCY = 4;
/** Time for canvases and animations to draw something before the screenshot. */
const SETTLE_MS = 2500;

// --- GitHub ------------------------------------------------------------------

async function listRepos() {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "projects-index" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const repos = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`https://api.github.com/users/${OWNER}/repos?type=owner&per_page=100&page=${page}`, { headers });
    if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
    const batch = await res.json();
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos.filter((repo) => repo.has_pages && !SKIP.has(repo.name.toLowerCase()));
}

// --- text helpers -------------------------------------------------------------

/** "p5-sand-simulator" → "p5 Sand Simulator". */
function humanize(name) {
  return name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => (/^p5/i.test(word) ? word.toLowerCase() : word[0].toUpperCase() + word.slice(1)))
    .join(" ");
}

/** The page's own title when it is a usable name, else the repo name made readable. */
function pickTitle(pageTitle, repoName) {
  const title = pageTitle.trim().split(/\s+[—|·]\s+/)[0].trim();
  const generic = /^((vite|react|vue|angular|svelte)\s*)?app$|^(document|index|home|untitled.*)$/i;
  if (!title || generic.test(title) || title.length > 32) return humanize(repoName);
  return title;
}

const isUrl = (text) => /^https?:\/\//i.test(text.trim());

/** The repo description, else the page's meta description (never a bare URL). */
function pickDescription(...candidates) {
  return candidates.map((c) => (c ?? "").trim()).find((c) => c && !isUrl(c)) ?? "";
}

// --- thumbnail overrides ----------------------------------------------------------

/**
 * A hand-picked image for a project's card: `overrides/<repo>.<png|jpg|jpeg|webp>`
 * (repo name in lower case). Used when the automatic screenshot doesn't show the
 * project well, e.g. a login screen.
 */
const OVERRIDE_TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

async function findOverride(repoName) {
  for (const [ext, type] of Object.entries(OVERRIDE_TYPES)) {
    const data = await readFile(`overrides/${repoName.toLowerCase()}.${ext}`).catch(() => undefined);
    if (data) return `data:${type};base64,${data.toString("base64")}`;
  }
  return undefined;
}

/**
 * The override framed for a 16:10 card whatever its shape: fitted whole in the
 * middle with rounded corners and a shadow, over a blurred, darkened copy of
 * itself, so a phone screenshot isn't cropped to its header.
 */
function framedOverride(src) {
  return `<!doctype html><html><body style="margin:0;width:100vw;height:100vh;overflow:hidden;background:#0d0d16">
<div style="position:absolute;inset:-60px;background:url('${src}') center/cover;filter:blur(36px) brightness(0.45) saturate(1.2)"></div>
<img src="${src}" style="position:absolute;left:50%;top:50%;translate:-50% -50%;max-width:92%;max-height:88%;border-radius:18px;box-shadow:0 24px 70px #000c,0 0 0 1px #ffffff1a">
</body></html>`;
}

// --- crawling -------------------------------------------------------------------

async function visit(context, repo) {
  const page = await context.newPage();
  try {
    const response = await page.goto(`https://${OWNER.toLowerCase()}.github.io/${repo.name}/`, {
      waitUntil: "load",
      timeout: 30_000,
    });
    if (!response || response.status() >= 400) {
      console.log(`skip ${repo.name}: HTTP ${response?.status() ?? "no response"}`);
      return undefined;
    }
    // Where GitHub's redirects lead, before any client-side routing (e.g. an app sending you to /login).
    const url = response.url();
    await page.waitForTimeout(SETTLE_MS);
    const pageTitle = await page.title();
    const meta = await page
      .$eval('meta[name="description"], meta[property="og:description"]', (el) => el.getAttribute("content") ?? "")
      .catch(() => "");
    let thumb = `thumbs/${repo.name.toLowerCase()}.jpg`;
    try {
      const override = await findOverride(repo.name);
      if (override) await page.setContent(framedOverride(override), { waitUntil: "load" });
      await page.screenshot({ path: `public/${thumb}`, type: "jpeg", quality: 72 });
    } catch (error) {
      console.log(`no screenshot for ${repo.name}: ${error.message}`);
      thumb = undefined;
    }
    console.log(`ok   ${repo.name} → ${url}`);
    return {
      repo: repo.name,
      title: pickTitle(pageTitle, repo.name),
      description: pickDescription(repo.description, meta),
      url,
      source: repo.html_url,
      language: repo.language ?? "",
      topics: repo.topics ?? [],
      created: repo.created_at,
      updated: repo.pushed_at,
      stars: repo.stargazers_count,
      archived: repo.archived,
      thumb,
    };
  } catch (error) {
    console.log(`skip ${repo.name}: ${error.message.split("\n")[0]}`);
    return undefined;
  } finally {
    await page.close();
  }
}

async function crawl(repos) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  // Laid out at 1280×800 and captured at half scale: 640×400 thumbnails.
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.5 });
  const results = [];
  const queue = [...repos];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let repo = queue.shift(); repo; repo = queue.shift()) {
        const project = await visit(context, repo);
        if (project) results.push(project);
      }
    }),
  );
  await browser.close();
  return results.sort((a, b) => b.created.localeCompare(a.created));
}

// --- main -------------------------------------------------------------------------

await rm(THUMBS, { recursive: true, force: true });
await mkdir(THUMBS, { recursive: true });

const repos = await listRepos();
console.log(`${repos.length} repos with Pages`);
const projects = await crawl(repos);
if (projects.length === 0) throw new Error("No project loaded: refusing to publish an empty index");

// The folder isn't in git (its only file is ignored), so a fresh checkout lacks it.
await mkdir(dirname(DATA), { recursive: true });
await writeFile(DATA, JSON.stringify(projects, null, 2) + "\n");
console.log(`${projects.length} projects written to ${DATA}`);
