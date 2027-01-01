"use client";

import { useEffect, useRef } from "react";
import { TURNSTILE_KEY } from "@/config/site";

type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void };
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const KEY = process.env.NEXT_PUBLIC_TURNSTILE_KEY ?? TURNSTILE_KEY;

let script: Promise<Turnstile> | null = null;
const load = () =>
  (script ??= new Promise<Turnstile>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.onload = () => resolve((window as unknown as { turnstile: Turnstile }).turnstile);
    s.onerror = () => {
      script = null;
      s.remove();
      reject(new Error("not loaded"));
    };
    document.head.append(s);
  }));

/** Cloudflare Turnstile: tells people from robots, mostly without a puzzle. Loaded only with the form for shared notes. A token works once: change `key` for a new one. */
export default function HumanCheck({ onToken }: { onToken: (token: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id: string | undefined;
    let alive = true;
    load().then(
      (t) => {
        if (!alive || !box.current) return;
        id = t.render(box.current, {
          sitekey: KEY,
          language: "en",
          theme: "light",
          size: "flexible",
          callback: onToken,
          "expired-callback": () => onToken(null),
          "error-callback": () => onToken(null),
        });
      },
      () => {},
    );
    return () => {
      alive = false;
      if (id) load().then((t) => t.remove(id!));
    };
  }, [onToken]);
  return <div ref={box} className="min-h-[65px]" />;
}
