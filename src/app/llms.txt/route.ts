import { SITE_DESCRIPTION, SITE_URL } from "@/config/site";
import { portfolio } from "@/content/portfolio";

export const dynamic = "force-static";

/** A plain summary of the site for AI tools, which cannot look around a 3D room (llmstxt.org). Facts only, all from the content file. */
export function GET() {
  const { about, projects, experience, contact } = portfolio;
  const text = [
    "# Zeynep Bayram",
    `> ${SITE_DESCRIPTION}`,
    about.paragraphs.join(" "),
    "The room is built with Next.js, React Three Fiber and three.js. Design and idea: Zeynep Bayram.",
    `## ${projects.title}`,
    projects.items.map((p) => `- ${p.codeUrl ? `[${p.name}](${p.codeUrl})` : p.name}: ${p.summary}`).join("\n"),
    `## ${experience.title}`,
    experience.items.map((e) => `- ${e.role}, ${e.company} (${e.period})`).join("\n"),
    `## ${contact.title}`,
    contact.links.map((l) => `- ${l.label}: ${l.value.startsWith("/") ? SITE_URL + l.value : l.value}`).join("\n"),
  ].join("\n\n");
  return new Response(`${text}\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
