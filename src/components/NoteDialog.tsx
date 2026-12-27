"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import HumanCheck from "./HumanCheck";
import { LIMITS, NoteRefused, PAPERS, notesAreShared, openNote, pinNote, removeNote, tidy, useNotes, type Note, type Paper } from "@/lib/notes";

const BUTTON = "h-11 rounded-full px-5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#3b352e] focus-visible:ring-offset-2 disabled:opacity-40";
const MAIN = `${BUTTON} bg-[#3b352e] text-white hover:bg-[#544c43]`;
const QUIET = `${BUTTON} text-[#3b352e] hover:bg-[#3b352e]/10`;
const LINE = "w-full border-0 border-b border-[#3b352e]/35 bg-transparent outline-none placeholder:text-[#3b352e]/60 focus:border-[#3b352e] focus:shadow-[0_1px_0_#3b352e]";

/** The sheet of paper in the visitor's hand: the form for a new note, or a pinned note up close. */
export default function NoteDialog() {
  const { open, notes } = useNotes();
  const note = notes.find((n) => n.id === open);
  if (open === "write") return <Sheet key="write">{(paper, setPaper) => <Write paper={paper} setPaper={setPaper} />}</Sheet>;
  if (note) return <Sheet key={note.id} paper={note.paper}>{() => <Read note={note} />}</Sheet>;
  return null;
}

function Sheet({ paper: fixed = "pink", children }: { paper?: Paper; children: (paper: Paper, setPaper: (p: Paper) => void) => React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [paper, setPaper] = useState<Paper>(fixed);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.querySelector<HTMLElement>("[data-first]")?.focus();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="note-title"
      // the room listens to W A S D, the arrows and Escape on the window
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        openNote(null);
      }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) openNote(null);
      }}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(23rem,calc(100vw-1.5rem))] overflow-y-auto rounded-[3px] p-0 text-[#3b352e] shadow-[0_24px_60px_rgba(59,53,46,0.35)] transition-colors backdrop:bg-[#3b352e]/25"
      style={{ backgroundColor: PAPERS[paper].color }}
    >
      <div className="px-6 py-5">{children(paper, setPaper)}</div>
    </dialog>
  );
}

function Write({ paper, setPaper }: { paper: Paper; setPaper: (p: Paper) => void }) {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "sent">("idle");
  const [error, setError] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const id = useId();
  const ready = tidy({ name, text, paper }).text !== "" && (!notesAreShared || token !== null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || state === "saving") return;
    setState("saving");
    setError("");
    try {
      await pinNote({ name, text, paper }, token ?? "");
      if (notesAreShared) setState("sent");
    } catch (e) {
      setError(e instanceof NoteRefused ? e.message : notesAreShared ? "Your note could not be sent. Please try again in a moment." : "Your note could not be saved. Your browser may not allow saving.");
      setState("idle");
      setToken(null);
      setAttempt((n) => n + 1);
    }
  };

  // Zeynep does not want visitors told that notes wait for approval; do not claim either that it is on the board
  if (state === "sent")
    return (
      <div className="flex flex-col gap-4">
        <h2 id="note-title" className="font-note text-4xl leading-none"><span role="status">Thanks for your note!</span></h2>
        <button type="button" ref={(el) => el?.focus()} onClick={() => openNote(null)} className={`${MAIN} self-end`}>Close</button>
      </div>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h2 id="note-title" className="font-note text-4xl leading-none">Leave me a note</h2>
      <fieldset className="flex gap-1">
        <legend className="mb-1.5 text-sm">Paper color</legend>
        {(Object.keys(PAPERS) as Paper[]).map((p) => (
          <label key={p} className="grid size-11 cursor-pointer place-items-center rounded-full has-focus-visible:ring-2 has-focus-visible:ring-[#3b352e]">
            <input type="radio" name="paper" value={p} checked={paper === p} onChange={() => setPaper(p)} aria-label={PAPERS[p].name} className="sr-only" />
            <span className={`size-8 rounded-full border-2 ${paper === p ? "border-[#3b352e]" : "border-white"}`} style={{ backgroundColor: PAPERS[p].color }} />
          </label>
        ))}
      </fieldset>
      <div>
        <label htmlFor={`${id}t`} className="text-sm">Your note</label>
        <textarea
          id={`${id}t`}
          data-first
          required
          rows={3}
          maxLength={LIMITS.text}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-describedby={`${id}c`}
          className={`font-note block resize-none text-2xl leading-8 ${LINE}`}
        />
        <p id={`${id}c`} className="mt-1 text-right text-xs tabular-nums">
          {text.length} / {LIMITS.text}
        </p>
      </div>
      <div>
        <label htmlFor={`${id}n`} className="text-sm">Your name (optional)</label>
        <input id={`${id}n`} autoComplete="given-name" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} className={`font-note h-10 text-2xl ${LINE}`} />
      </div>
      {!notesAreShared && <p className="text-xs leading-5">This is a trial version: your note is visible only in this browser.</p>}
      {notesAreShared && <HumanCheck key={attempt} onToken={setToken} />}
      {error && <p role="alert" className="text-sm font-medium text-[#8f2424]">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => openNote(null)} className={QUIET}>Cancel</button>
        <button type="submit" disabled={!ready || state === "saving"} className={MAIN}>{notesAreShared ? "Send" : "Pin to the board"}</button>
      </div>
    </form>
  );
}

function Read({ note }: { note: Note }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex min-h-64 flex-col gap-4">
      <h2 id="note-title" className="text-sm">{note.name ? `From ${note.name}` : "From a visitor"}</h2>
      <p className="font-note grow whitespace-pre-wrap text-3xl leading-9 [overflow-wrap:anywhere]">{note.text}</p>
      <p className="text-xs">{new Date(note.at).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}</p>
      {failed && <p role="alert" className="text-sm font-medium text-[#8f2424]">The note could not be removed.</p>}
      <div className="flex justify-end gap-2">
        {/* in this browser every note is the visitor's own */}
        {!notesAreShared && (
          <button type="button" onClick={() => removeNote(note.id).catch(() => setFailed(true))} className={QUIET}>Remove note</button>
        )}
        <button type="button" data-first onClick={() => openNote(null)} className={MAIN}>Close</button>
      </div>
    </div>
  );
}
