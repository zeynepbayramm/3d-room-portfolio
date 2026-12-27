/** What a note may look like. Used by the room and, once online, again by the server (server/notesApi.ts). */
export const PAPERS = {
  pink: { name: "Pink", color: "#f7c8c8" },
  butter: { name: "Yellow", color: "#fae4a3" },
  sage: { name: "Green", color: "#cae0c0" },
  sky: { name: "Blue", color: "#c1daed" },
  lilac: { name: "Lilac", color: "#dacaeb" },
} as const;
export type Paper = keyof typeof PAPERS;

export type NoteDraft = { name: string; text: string; paper: Paper };
export type Note = NoteDraft & { id: string; at: number };

export const LIMITS = { name: 24, text: 140 } as const;

/** Plain text only: no control or direction-changing characters, no walls of empty lines, never longer than the limit. */
export function tidy({ name, text, paper }: NoteDraft): NoteDraft {
  const plain = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n\u200d]/gu, "");
  const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n).replace(/[\ud800-\udbff]$/, "") : s).trim();
  return {
    name: cut(plain(name).replace(/\s+/g, " ").trim(), LIMITS.name),
    text: cut(plain(text).replace(/[^\S\n]+/g, " ").replace(/\n{2,}/g, "\n").trim(), LIMITS.text),
    paper,
  };
}

/** Tidies something of unknown origin; null when it is not a usable note. */
export function parseDraft(v: unknown): NoteDraft | null {
  if (!v || typeof v !== "object") return null;
  const { name, text, paper } = v as Record<string, unknown>;
  if (typeof name !== "string" || typeof text !== "string" || typeof paper !== "string" || !Object.hasOwn(PAPERS, paper)) return null;
  const clean = tidy({ name, text, paper: paper as Paper });
  return clean.text ? clean : null;
}

/** Web addresses are what spam is after, and a note needs none. */
export const hasLink = (s: string) => /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|info|biz|io|co|ru|cn|xyz|top|shop|site|online|link|click|live|app|dev)\b/i.test(s);
