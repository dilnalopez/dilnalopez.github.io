/**
 * The projects collected by `scripts/crawl.mjs`, and the helpers the pages use
 * to show them.
 */
export interface Project {
  /** Repo name, e.g. "advent-of-code-2026". */
  repo: string;
  title: string;
  description: string;
  /** Where the site lives, after GitHub's redirects. */
  url: string;
  /** The repo on GitHub. */
  source: string;
  language: string;
  topics: string[];
  /** When the repo was created, ISO date: the order of the list. */
  created: string;
  /** Last push, ISO date. */
  updated: string;
  stars: number;
  archived: boolean;
  /** Thumbnail path under `public/`, when the screenshot worked. */
  thumb?: string;
}

/** Host every project shares; the others have a domain of their own. */
export const PROJECTS_HOST = "projects.aleixferre.com";

/**
 * `src/data/projects.json`, most recently created first. A glob rather than an import so a
 * missing file (not crawled yet) gives an empty list instead of failing, and
 * `astro dev` still starts: run `npm run crawl` to fill it.
 */
const crawled = import.meta.glob<Project[]>("../data/projects.json", { eager: true, import: "default" });

export async function loadProjects(): Promise<Project[]> {
  const projects = Object.values(crawled)[0] ?? [];
  return [...projects].sort((a, b) => b.created.localeCompare(a.created));
}

/** GitHub's language colours (linguist), for the dot next to each language. */
const LANGUAGE_COLORS: Record<string, string> = {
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

export const languageColor = (language: string) => LANGUAGE_COLORS[language] ?? "#8f8aa3";

/** "Dec 2026". */
export const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });

/** "Gantt Editor Online" → "GE", for cards without a thumbnail. */
export const initials = (title: string) =>
  title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
