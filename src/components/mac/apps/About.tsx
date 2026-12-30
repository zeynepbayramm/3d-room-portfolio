"use client";

import { linkTarget, portfolio, type BoardNote } from "@/content/portfolio";
import Todo from "../Todo";

const { about, education, achievements, contact } = portfolio;
const TABS = [
  ["about", "About"],
  ["education", "Education"],
  ["contact", "Contact"],
] as const;

const NoteCards = ({ items }: { items: BoardNote[] }) =>
  items.map((n, i) => (
    <section key={i} className="mac-card">
      {n.when && <small><Todo>{n.when}</Todo></small>}
      <h4><Todo>{n.title}</Todo></h4>
      <p><Todo>{n.text}</Todo></p>
    </section>
  ));

export type AboutTab = (typeof TABS)[number][0];

/** Bio, education, achievements and contact in one window, for visitors who stay at the computer. */
export default function About({ tab, onTab: setTab }: { tab: AboutTab; onTab: (tab: AboutTab) => void }) {
  return (
    <div className="mac-split">
      <nav className="mac-side" aria-label="Sections">
        {TABS.map(([id, name]) => (
          <button key={id} type="button" aria-current={tab === id ? "true" : undefined} onClick={() => setTab(id)}>{name}</button>
        ))}
      </nav>
      <div className="mac-main">
        <div className="mac-scroll" key={tab} tabIndex={0} role="region" aria-label={TABS.find(([id]) => id === tab)![1]}>
          {tab === "about" && (
            <article className="mac-page">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {about.photo && <img className="mac-photo" src={about.photo} alt="Zeynep" />}
              <h3>{about.title}</h3>
              {about.paragraphs.filter(Boolean).map((p, i) => <p key={i}><Todo>{p}</Todo></p>)}
              <h4>{about.toolsTitle}</h4>
              <ul className="mac-chips">{about.tools.filter(Boolean).map((t, i) => <li key={i}><Todo>{t}</Todo></li>)}</ul>
              <NoteCards items={about.notes} />
            </article>
          )}
          {tab === "education" && (
            <article className="mac-page">
              <h3>{education.title}</h3>
              {education.items.map((e, i) => {
                const href = linkTarget(e.url);
                return (
                  <section key={i} className="mac-card">
                    <small>{e.kind}</small>
                    <h4><Todo>{e.title}</Todo></h4>
                    <p><Todo>{[e.institution, e.period, e.gpa].filter(Boolean).join("  ·  ")}</Todo></p>
                    {href && <a className="mac-button" href={href} target="_blank" rel="noopener noreferrer">View document ↗</a>}
                  </section>
                );
              })}
              {achievements.items.length > 0 && <h3>{achievements.title}</h3>}
              <NoteCards items={achievements.items} />
            </article>
          )}
          {tab === "contact" && (
            <article className="mac-page">
              <h3>{contact.title}</h3>
              {contact.text && <p><Todo>{contact.text}</Todo></p>}
              {contact.links.filter((l) => l.value).map((l) => {
                const href = linkTarget(l.value);
                return (
                  <p key={l.kind} className="mac-contact">
                    <strong>{l.label}</strong>
                    {href ? <a href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer">{l.kind === "cv" ? "Open CV" : l.value.replace(/^https?:\/\/(www\.)?|\/$/g, "")}</a> : <Todo>{l.value}</Todo>}
                  </p>
                );
              })}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
