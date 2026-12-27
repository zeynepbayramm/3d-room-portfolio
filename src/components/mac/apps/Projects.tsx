"use client";

import { useState } from "react";
import { linkTarget, portfolio, type Project } from "@/content/portfolio";
import { folderIcon } from "../icons";
import Todo from "../Todo";

const { title, items } = portfolio.projects;

function Links({ project }: { project: Project }) {
  if (!project.liveUrl && !project.codeUrl) return null;
  const links: [string, string][] = [["View project", project.liveUrl], ["View code", project.codeUrl]];
  return (
    <p className="mac-links">
      {links.map(([label, value]) => {
        if (!value) return null;
        const href = linkTarget(value);
        return href ? (
          <a key={label} className="mac-button is-main" href={href} target="_blank" rel="noopener noreferrer">
            {label} ↗
          </a>
        ) : (
          <span key={label} className="mac-pending">
            {label}: <Todo>{value}</Todo>
          </span>
        );
      })}
    </p>
  );
}

function Detail({ project }: { project: Project }) {
  const facts = [project.year, project.role].filter(Boolean).join("  ·  ");
  const tech = project.tech.filter(Boolean);
  return (
    <article className="mac-page">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {project.image && <img className="mac-shot" src={project.image} alt={`Screenshot of ${project.name}`} />}
      <h3><Todo>{project.name}</Todo></h3>
      <p className="mac-lead"><Todo>{project.summary}</Todo></p>
      {facts && <p className="mac-soft"><Todo>{facts}</Todo></p>}
      {project.detail && <p><Todo>{project.detail}</Todo></p>}
      {tech.length > 0 && <ul className="mac-chips">{tech.map((t, i) => <li key={i}><Todo>{t}</Todo></li>)}</ul>}
      <Links project={project} />
    </article>
  );
}

/** File window: one folder per project. `open` is the project being read, or null for the folder list. */
export default function Projects({ open, onOpen }: { open: number | null; onOpen: (i: number | null) => void }) {
  const [list, setList] = useState(false);
  const project = open === null ? undefined : items[open];
  return (
    <div className="mac-split">
      <nav className="mac-side" aria-label="Folders">
        <button type="button" aria-current={open === null ? "true" : undefined} onClick={() => onOpen(null)}>
          All projects
        </button>
        {items.map((p, i) => (
          <button key={i} type="button" aria-current={open === i ? "true" : undefined} onClick={() => onOpen(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={folderIcon(i)} alt="" />
            <span><Todo>{p.name}</Todo></span>
          </button>
        ))}
      </nav>
      <div className="mac-main">
        <div className="mac-tools">
          <button type="button" className="mac-button" disabled={!project} onClick={() => onOpen(null)}>‹ Back</button>
          <strong>{project ? `${open! + 1} / ${items.length}` : `${items.length} ${items.length === 1 ? "folder" : "folders"}`}</strong>
          {project ? (
            <button type="button" className="mac-button" disabled={items.length < 2} onClick={() => onOpen((open! + 1) % items.length)}>Next ›</button>
          ) : (
            <button type="button" className="mac-button" onClick={() => setList((v) => !v)}>{list ? "Icons" : "List"}</button>
          )}
        </div>
        <div className="mac-scroll" key={open ?? "all"} tabIndex={0} role="region" aria-label={project ? project.name : title}>
          {project ? (
            <Detail project={project} />
          ) : (
            <ul className={list ? "mac-rows" : "mac-folders"}>
              {items.map((p, i) => (
                <li key={i}>
                  <button type="button" onClick={() => onOpen(i)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={folderIcon(i)} alt="" />
                    <span><Todo>{p.name}</Todo></span>
                    {list && p.year && <small><Todo>{p.year}</Todo></small>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
