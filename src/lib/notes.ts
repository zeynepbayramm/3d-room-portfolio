import { useSyncExternalStore } from "react";
import { parseDraft, tidy, type Note, type NoteDraft } from "./noteRules";

export * from "./noteRules";

/* ---------------------------------------------------------------- storage */

/** Where the notes of the board (components/room/content/NoteBoard.tsx) are kept. */
export type NoteStore = {
  /** true when notes go to Zeynep first and then to everyone */
  shared: boolean;
  list: () => Promise<Note[]>;
  /** `token` proves a human wrote it (components/HumanCheck.tsx); only a shared store asks for it */
  add: (note: Note, token: string) => Promise<void>;
  /** only for the visitor's own browser; shared notes are removed on the approval page */
  remove?: (id: string) => Promise<void>;
};

/** Message for the visitor when a note was refused. */
export class NoteRefused extends Error {}

const KEY = "zeynep-room-notes";
const KEEP = 60;

/** Reads one stored entry; anything damaged is dropped. */
function parse(v: unknown): Note | null {
  const draft = parseDraft(v);
  if (!draft) return null;
  const { id, at } = v as Record<string, unknown>;
  return typeof id === "string" && typeof at === "number" ? { ...draft, id, at } : null;
}
const parseList = (v: unknown) => (Array.isArray(v) ? v.map(parse).filter((n) => n !== null) : []);

const read = (): Note[] => {
  try {
    return parseList(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return [];
  }
};
const write = (list: Note[]) => localStorage.setItem(KEY, JSON.stringify(list.slice(-KEEP)));

/** Keeps the notes in the visitor's own browser. */
const browserStore: NoteStore = {
  shared: false,
  list: async () => read(),
  add: async (note) => write([...read(), note]),
  remove: async (id) => write(read().filter((n) => n.id !== id)),
};

/** Sends notes to the site's server, where they wait for Zeynep's approval (server/notesApi.ts). */
const onlineStore: NoteStore = {
  shared: true,
  list: async () => {
    const r = await fetch("/api/notes");
    return r.ok ? parseList(await r.json()) : [];
  },
  add: async ({ name, text, paper }, token) => {
    const r = await fetch("/api/notes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, text, paper, token }) });
    if (r.ok) return;
    const { error } = (await r.json().catch(() => ({}))) as { error?: string };
    throw error ? new NoteRefused(error) : new Error("not saved");
  },
};

/** Set NEXT_PUBLIC_NOTES=online when building for the internet; without it notes stay in the browser. */
const store: NoteStore = process.env.NEXT_PUBLIC_NOTES === "online" ? onlineStore : browserStore;
export const notesAreShared = store.shared;

/* ------------------------------------------------------------------ state */

/** `open`: the note being read, "write" for the form, or null. `fresh`: the note pinned just now. */
type State = { notes: Note[]; open: string | null; fresh: string | null };
const EMPTY: State = { notes: [], open: null, fresh: null };
let state = EMPTY;
const listeners = new Set<() => void>();
const set = (part: Partial<State>) => {
  state = { ...state, ...part };
  listeners.forEach((fn) => fn());
};
let loaded = false;
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  if (!loaded) {
    loaded = true;
    store.list().then((notes) => set({ notes }), () => {});
  }
  return () => void listeners.delete(fn);
};
export const useNotes = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

export const openNote = (open: string | null) => set({ open });

/** Rejects when the note could not be saved. A shared note is not pinned yet: it waits for approval. */
export async function pinNote(draft: NoteDraft, token = "") {
  const note: Note = { ...tidy(draft), id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: Date.now() };
  await store.add(note, token);
  if (store.shared) return;
  set({ notes: [...state.notes, note], open: null, fresh: note.id });
}

export async function removeNote(id: string) {
  await store.remove?.(id);
  set({ notes: state.notes.filter((n) => n.id !== id), open: null });
}
