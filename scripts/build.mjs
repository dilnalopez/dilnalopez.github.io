/**
 * Builds the projects index (dist/) from the account's GitHub repos:
 *
 * 1. Lists every repo with GitHub Pages (except this one and the main site).
 * 2. Opens each site through aleixferre.github.io/<repo>/, which GitHub
 *    redirects to wherever it really lives (projects.aleixferre.com/<repo>/
 *    or the repo's own domain). Sites that don't load are left out.
 * 3. Screenshots each one for its card and reads its <title> and description.
 * 4. Renders src/index.html with one card per project.
 *
 * Env: GITHUB_TOKEN (optional, raises the API rate limit), CHROME_PATH
 * (optional, a local Chrome instead of Playwright's Chromium).
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const OWNER = "AleixFerre";
/** Repos with Pages that are not projects: this index and the main site. */
const SKIP = new Set([`${OWNER}.github.io`, "www.aleixferre.com"].map((name) => name.toLowerCase()));
const OUT = "dist";
const CONCURRENCY = 4;
/** Time for canvases and animations to draw something before the screenshot. */
const SETTLE_MS = 2500;

/** GitHub's language colours (linguist), for the dot next to each language. */
const LANGUAGE_COLORS = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  HTML: "#e34c26",
  CSS: "#663399",
  SCSS: "#c6538c",
  Astro: "#ff5a03",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  "C#": "#178600",
  Python: "#3572a5",
};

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

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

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

const monthYear = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });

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
async function framedOverride(src) {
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
      if (override) await page.setContent(await framedOverride(override), { waitUntil: "load" });
      await page.screenshot({ path: `${OUT}/${thumb}`, type: "jpeg", quality: 72 });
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
  return results.sort((a, b) => b.updated.localeCompare(a.updated));
}

// --- rendering ------------------------------------------------------------------

const GITHUB_ICON =
  '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>';

function card(project) {
  const color = LANGUAGE_COLORS[project.language] ?? "#8f8aa3";
  const search = [project.title, project.repo, project.description, project.language, ...project.topics]
    .join(" ")
    .toLowerCase();
  const initials = project.title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const cover = project.thumb
    ? `<img src="${project.thumb}" alt="" width="640" height="400" loading="lazy" decoding="async">`
    : `<span class="placeholder" aria-hidden="true">${escapeHtml(initials)}</span>`;
  const meta = [
    project.language &&
      `<span class="lang"><i style="--dot:${color}"></i>${escapeHtml(project.language)}</span>`,
    `<span>Updated ${monthYear(project.updated)}</span>`,
    project.stars > 0 && `<span>★ ${project.stars}</span>`,
    project.archived && `<span class="badge">Archived</span>`,
  ].filter(Boolean);
  const host = new URL(project.url).host;
  const ownDomain = host !== "projects.aleixferre.com";

  return `<li class="card" data-title="${escapeHtml(project.title.toLowerCase())}" data-updated="${project.updated}" data-lang="${escapeHtml(project.language)}" data-search="${escapeHtml(search)}">
  <div class="cover">${cover}</div>
  <div class="body">
    <h2><a class="title" href="${escapeHtml(project.url)}">${escapeHtml(project.title)}</a></h2>
    ${project.description ? `<p class="desc">${escapeHtml(project.description)}</p>` : ""}
    ${ownDomain ? `<p class="domain">${escapeHtml(host)}</p>` : ""}
    <div class="meta">${meta.join("")}</div>
  </div>
  <a class="source" href="${escapeHtml(project.source)}" aria-label="Source code of ${escapeHtml(project.title)} on GitHub" title="Source on GitHub">${GITHUB_ICON}</a>
</li>`;
}

function languageChips(projects) {
  const counts = new Map();
  for (const { language } of projects) if (language) counts.set(language, (counts.get(language) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(
      ([language, count]) =>
        `<button type="button" data-lang="${escapeHtml(language)}" aria-pressed="false"><i style="--dot:${LANGUAGE_COLORS[language] ?? "#8f8aa3"}"></i>${escapeHtml(language)} <span>${count}</span></button>`,
    )
    .join("");
}

// --- main -------------------------------------------------------------------------

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/thumbs`, { recursive: true });

const repos = await listRepos();
console.log(`${repos.length} repos with Pages`);
const projects = await crawl(repos);
if (projects.length === 0) throw new Error("No project loaded: refusing to publish an empty index");

const template = await readFile("src/index.html", "utf8");
const html = template
  .replaceAll("{{COUNT}}", String(projects.length))
  .replace("{{CHIPS}}", languageChips(projects))
  .replace("{{CARDS}}", projects.map(card).join("\n"))
  .replace("{{BUILT}}", new Date().toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" }));
await writeFile(`${OUT}/index.html`, html);
await writeFile(`${OUT}/projects.json`, JSON.stringify(projects, null, 2));
console.log(`${projects.length} projects written to ${OUT}/`);
