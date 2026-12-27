"use client";

import { useEffect, useRef, useState } from "react";
import { recall, remember } from "../store";

type Note = { id: number; text: string };
const KEY = "zeynep-notes";

const saved = (): Note[] => {
  const v = recall<unknown>(KEY, []);
  return Array.isArray(v) ? v.filter((n): n is Note => typeof n?.id === "number" && typeof n?.text === "string") : [];
};

/** The visitor's own notes, kept in their browser. */
export default function Notes() {
  const [notes, setNotes] = useState<Note[]>(saved);
  const [open, setOpen] = useState<number | null>(() => saved()[0]?.id ?? null);
  const area = useRef<HTMLTextAreaElement>(null);
  const note = notes.find((n) => n.id === open);
  useEffect(() => remember(KEY, notes), [notes]);

  const add = () => {
    const id = Date.now();
    setNotes((all) => [{ id, text: "" }, ...all]);
    setOpen(id);
    requestAnimationFrame(() => area.current?.focus());
  };
  const drop = () => {
    const left = notes.filter((n) => n.id !== open);
    setNotes(left);
    setOpen(left[0]?.id ?? null);
  };

  return (
    <div className="mac-split">
      <nav className="mac-side" aria-label="Notes">
        <button type="button" className="is-action" onClick={add}>+ New note</button>
        {notes.map((n) => (
          <button key={n.id} type="button" aria-current={n.id === open ? "true" : undefined} onClick={() => setOpen(n.id)}>
            <span>{n.text.trim().split("\n")[0] || "Empty note"}</span>
          </button>
        ))}
      </nav>
      <div className="mac-main">
        {note ? (
          <>
            <div className="mac-tools">
              <strong>{new Date(note.id).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}</strong>
              <button type="button" className="mac-button" onClick={drop}>Delete note</button>
            </div>
            <textarea
              ref={area}
              className="mac-scroll mac-paper"
              aria-label="Note"
              placeholder="Write here…"
              value={note.text}
              onChange={(e) => setNotes((all) => all.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n)))}
            />
          </>
        ) : (
          <div className="mac-empty">
            <p>You can write your own notes here. They are kept only in your browser.</p>
            <button type="button" className="mac-button is-main" onClick={add}>Write the first note</button>
          </div>
        )}
      </div>
    </div>
  );
}
