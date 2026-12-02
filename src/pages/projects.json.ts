/** The same data as the page, at /projects.json, for anything that wants to reuse it. */
import type { APIRoute } from "astro";
import { loadProjects } from "../lib/projects";

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await loadProjects(), null, 2), {
    headers: { "Content-Type": "application/json" },
  });
