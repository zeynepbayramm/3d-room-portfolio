/** Icons drawn for this site, as small SVG files: the same picture works in the page and on the canvas. */

export type AppId = "projects" | "experience" | "about" | "notes" | "terminal" | "calendar" | "calculator" | "settings";

const uri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const svg = (body: string, defs = "") => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><defs>${defs}</defs>${body}</svg>`);
const fade = (id: string, a: string, b: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
/** The rounded tile every app icon sits on. */
const tile = (a: string, b: string, body: string, defs = "") =>
  svg(`<rect x="3" y="3" width="58" height="58" rx="14" fill="url(#t)"/><rect x="3.5" y="3.5" width="57" height="57" rx="13.5" fill="none" stroke="#fff" stroke-opacity=".35"/>${body}`, fade("t", a, b) + defs);

const cog = Array.from({ length: 8 }, (_, i) => `<rect x="28.6" y="12.5" width="6.8" height="9" rx="2.2" transform="rotate(${i * 45} 32 32)"/>`).join("");
const petals = Array.from({ length: 6 }, (_, i) => `<ellipse cx="32" cy="21" rx="7.4" ry="11.5" fill="#fff" fill-opacity=".55" transform="rotate(${i * 60} 32 32)"/>`).join("");

const fixed: Record<Exclude<AppId, "calendar">, string> = {
  projects: tile(
    "#ffd9d6",
    "#f2a3a8",
    `<path d="M14 22a4 4 0 0 1 4-4h8.6a4 4 0 0 1 2.9 1.2l2.7 2.8H46a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#fff" fill-opacity=".72"/><path d="M14 29h36v15a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#fff"/>`,
  ),
  experience: tile(
    "#c9dfc4",
    "#8fb892",
    `<path d="M25 22v-3.5a3.5 3.5 0 0 1 3.5-3.5h7a3.5 3.5 0 0 1 3.5 3.5V22" fill="none" stroke="#fff" stroke-width="3.4"/><rect x="13" y="21" width="38" height="27" rx="5" fill="#fff"/><path d="M13 33h38" stroke="#8fb892" stroke-width="2.6"/><rect x="28" y="30" width="8" height="6.5" rx="2" fill="#6f9c74"/>`,
  ),
  about: tile("#f6c1d0", "#c987b8", `${petals}<circle cx="32" cy="32" r="6" fill="#ffe7a8"/>`),
  notes: tile(
    "#ffffff",
    "#f4f0e6",
    `<path d="M3 17a14 14 0 0 1 14-14h30a14 14 0 0 1 14 14v3H3z" fill="#f7cf6b"/><path d="M14 30h36M14 38h36M14 46h22" stroke="#b9b2a2" stroke-width="2.6" stroke-linecap="round"/>`,
  ),
  terminal: tile("#4a4a52", "#212126", `<path d="M16 23l9 8-9 8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 41h15" stroke="#f5b9bd" stroke-width="4" stroke-linecap="round"/>`),
  calculator: tile(
    "#5b5b63",
    "#2e2e34",
    `<rect x="14" y="13" width="36" height="11" rx="3" fill="#dfeee4"/>${[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => `<circle cx="${18.2 + c * 9.2}" cy="${32 + r * 8.6}" r="3.4" fill="${c === 3 ? "#f6a26b" : "#d9d9de"}"/>`)).join("")}`,
  ),
  settings: tile("#dfe3e8", "#a3abb6", `<g fill="#4a5059">${cog}<circle cx="32" cy="32" r="13.5"/></g><circle cx="32" cy="32" r="6" fill="#d3d8de"/>`),
};

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short" });
const calendar = (d: Date) =>
  tile(
    "#ffffff",
    "#f3f1ee",
    `<text x="32" y="20" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#e0656c" text-anchor="middle">${MONTH.format(d).toUpperCase()}</text><text x="32" y="49" font-family="system-ui,sans-serif" font-size="30" font-weight="400" fill="#2b2a2d" text-anchor="middle">${d.getDate()}</text>`,
  );

export const appIcon = (id: AppId, today: Date) => (id === "calendar" ? calendar(today) : fixed[id]);

const FOLDER_TONES: [string, string][] = [
  ["#f7bcc0", "#ee979f"],
  ["#a9cdec", "#82b1dc"],
  ["#bfd8b8", "#98bf90"],
  ["#d3c4ea", "#b3a0d8"],
  ["#f6d79a", "#ebbd6c"],
];
const folders = FOLDER_TONES.map(([a, b]) =>
  svg(
    `<path d="M5 17a5 5 0 0 1 5-5h13a5 5 0 0 1 3.6 1.5L30 17h24a5 5 0 0 1 5 5v25a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z" fill="${b}"/><path d="M5 25a4 4 0 0 1 4-4h46a4 4 0 0 1 4 4v22a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z" fill="url(#t)"/><path d="M9 21.6h46" stroke="#fff" stroke-opacity=".6" stroke-linecap="round"/>`,
    fade("t", a, b),
  ),
);
export const folderIcon = (i: number) => folders[i % folders.length];

export const APPS: { id: AppId; name: string }[] = [
  { id: "projects", name: "Projects" },
  { id: "experience", name: "Experience" },
  { id: "about", name: "About" },
  { id: "notes", name: "Notes" },
  { id: "terminal", name: "Terminal" },
  { id: "calendar", name: "Calendar" },
  { id: "calculator", name: "Calculator" },
  { id: "settings", name: "Settings" },
];
export const appName = (id: AppId) => APPS.find((a) => a.id === id)!.name;
