import type { Metadata } from "next";
import RoomLoader from "@/components/RoomLoader";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/config/site";
import { linkTarget, portfolio } from "@/content/portfolio";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const { about, projects, contact } = portfolio;
const links = contact.links.map((l) => ({ ...l, href: linkTarget(l.value) })).filter((l) => l.href !== null);

/** Who made the site, in the form search engines read (schema.org). */
const facts = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: SITE_URL,
  name: SITE_TITLE,
  description: SITE_DESCRIPTION,
  mainEntity: {
    "@type": "Person",
    name: "Zeynep Bayram",
    url: SITE_URL,
    description: about.paragraphs.join(" "),
    knowsAbout: about.tools,
    alumniOf: portfolio.education.items.filter((e) => e.kind === "Education").map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
    sameAs: contact.links.filter((l) => l.kind === "linkedin" || l.kind === "github").map((l) => l.value),
  },
};

export default function Home() {
  return (
    <main className="fixed inset-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(facts).replace(/</g, "\\u003c") }} />
      <RoomLoader />
      {/* the room needs JavaScript; without it the same facts are here as plain text */}
      <noscript>
        <div className="fixed inset-0 z-50 overflow-y-auto bg-white p-8 leading-7 text-[#3b352e]">
          <h1 className="text-2xl font-semibold">Zeynep Bayram</h1>
          <p>{about.paragraphs.join(" ")}</p>
          <p>The 3D room needs JavaScript. Here is the short version:</p>
          <h2 className="mt-4 text-xl font-semibold">{projects.title}</h2>
          <ul>
            {projects.items.map((p) => (
              <li key={p.name}>
                {p.codeUrl ? <a href={p.codeUrl} className="underline">{p.name}</a> : p.name}: {p.summary}
              </li>
            ))}
          </ul>
          <h2 className="mt-4 text-xl font-semibold">{contact.title}</h2>
          <ul>
            {links.map((l) => (
              <li key={l.kind}><a href={l.href!} className="underline">{l.label}</a></li>
            ))}
          </ul>
        </div>
      </noscript>
    </main>
  );
}
