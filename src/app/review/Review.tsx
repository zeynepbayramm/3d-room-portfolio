"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PAPERS, notesAreShared, type Note } from "@/lib/notes";

type Lists = { waiting: Note[]; approved: Note[] };
const BUTTON = "h-11 rounded-full px-5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#3b352e] focus-visible:ring-offset-2 disabled:opacity-40";
const MAIN = `${BUTTON} bg-[#3b352e] text-white hover:bg-[#544c43]`;
const QUIET = `${BUTTON} text-[#3b352e] hover:bg-[#3b352e]/10`;

const call = async (path: string, data?: unknown) => {
  const r = await fetch(`/api/review/${path}`, data === undefined ? undefined : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
  return { status: r.status, body: await r.json() };
};
const OFFLINE = "Could not connect. Please try again in a moment.";

/** Zeynep's page: approve or delete notes. The server checks the session on every call; this page itself holds nothing secret. */
export default function Review() {
  const [lists, setLists] = useState<Lists | null>(null);
  const [view, setView] = useState<"loading" | "login" | "list">("loading");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  /** the note the mail was about */
  const [asked, setAsked] = useState("");

  const load = useCallback(async () => {
    try {
      const { status, body } = await call("notes");
      if (status === 200) setLists(body);
      else if (status !== 401) setError(body.error);
      setView(status === 200 ? "list" : "login");
    } catch {
      setError(OFFLINE);
      setView("login");
    }
  }, []);
  useEffect(() => {
    if (notesAreShared) void load();
    const read = () => setAsked(location.hash.slice(1));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [load]);

  const act = async (id: string, action: "approve" | "delete") => {
    setBusy(id);
    setError("");
    try {
      const { status, body } = await call("notes", { id, action });
      if (status === 200) setLists(body);
      else {
        setError(body.error);
        if (status === 401) setView("login");
      }
    } catch {
      setError(OFFLINE);
    }
    setBusy("");
  };

  return (
    <main className="h-dvh overflow-y-auto bg-[#f6f4f0] px-4 py-8 text-[#3b352e]">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <header className="flex items-center justify-between gap-4">
          <h1 className="font-note text-5xl leading-none">Note board</h1>
          {view === "list" && (
            <button
              type="button"
              className={QUIET}
              onClick={async () => {
                await call("logout", {}).catch(() => {});
                setLists(null);
                setView("login");
              }}
            >
              Log out
            </button>
          )}
        </header>
        {!notesAreShared ? (
          <p>This page will work once the site is online.</p>
        ) : (
          <>
            {error && <p role="alert" className="font-medium text-[#8f2424]">{error}</p>}
            {view === "loading" && <p role="status">Loading notes…</p>}
            {view === "login" && (
              <Login
                onDone={() => {
                  setError("");
                  void load();
                }}
              />
            )}
            {view === "list" && lists && (
              <>
                <Group title="Waiting for approval" empty="No notes are waiting." notes={lists.waiting} asked={asked}>
                  {(n) => (
                    <>
                      <button type="button" disabled={!!busy} onClick={() => act(n.id, "delete")} className={QUIET}>Delete</button>
                      <button type="button" disabled={!!busy} onClick={() => act(n.id, "approve")} className={MAIN}>Approve</button>
                    </>
                  )}
                </Group>
                <Group title="On the board" empty="No notes on the board yet." notes={lists.approved} asked={asked}>
                  {(n) => <button type="button" disabled={!!busy} onClick={() => act(n.id, "delete")} className={QUIET}>Delete from board</button>}
                </Group>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Group({ title, empty, notes, asked, children }: { title: string; empty: string; notes: Note[]; asked: string; children: (n: Note) => React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">
        {title} ({notes.length})
      </h2>
      {!notes.length && <p className="text-sm">{empty}</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {notes.map((n) => (
          <li
            key={n.id}
            ref={n.id === asked ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
            className={`flex flex-col gap-3 rounded-[3px] p-5 shadow-[0_4px_14px_rgba(59,53,46,0.14)] ${n.id === asked ? "outline-2 outline-offset-2 outline-[#3b352e]" : ""}`}
            style={{ backgroundColor: PAPERS[n.paper].color }}
          >
            <p className="font-note grow whitespace-pre-wrap text-2xl leading-8 [overflow-wrap:anywhere]">{n.text}</p>
            <p className="text-sm">
              {n.name || "Anonymous"}, {new Date(n.at).toLocaleString("en-US", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}
            </p>
            <div className="flex justify-end gap-2">{children(n)}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { status, body } = await call("login", { password });
      if (status === 200) return onDone();
      setError(body.error);
    } catch {
      setError(OFFLINE);
    }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="flex max-w-sm flex-col gap-3">
      <label htmlFor="password" className="text-sm">Password</label>
      <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 rounded-lg border border-[#3b352e]/40 bg-white px-3 outline-none focus:border-[#3b352e] focus:ring-1 focus:ring-[#3b352e]" />
      {error && <p role="alert" className="text-sm font-medium text-[#8f2424]">{error}</p>}
      <button type="submit" disabled={busy || !password} className={`${MAIN} self-start`}>Log in</button>
    </form>
  );
}
