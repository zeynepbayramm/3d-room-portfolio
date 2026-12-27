"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useAim } from "@/lib/roomAim";
import { isStop, useRoomFocus } from "@/lib/roomFocus";
import { signParts, signTracker, signUsed, useSigns, type Sign, type SignParts } from "@/lib/signs";

/** seconds: how long after the camera has settled the hint comes, how long it stays, and the pause between two */
const HINT = { after: 1.5, stays: 3, pause: 12, times: 3 };
/** a white line would vanish on the white walls and bedding without a little shade around it */
const SHADE = "drop-shadow(0 0 1px rgb(59 53 46 / 0.55)) drop-shadow(0 1px 4px rgb(59 53 46 / 0.4))";
const FADE = 500; // ms, the same as duration-500 below

const parts = (id: string) => {
  let p = signParts.get(id);
  if (!p) signParts.set(id, (p = { frame: null, button: null, until: 0 } satisfies SignParts));
  return p;
};

let shownTimes = 0;

/** True a few times at the start, while the visitor has not clicked anything in the room yet. */
function useHint(active: boolean) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const show = () => {
      if (shownTimes++ >= HINT.times) return;
      setOn(true);
      timer = window.setTimeout(hide, HINT.stays * 1000);
    };
    const hide = () => {
      setOn(false);
      timer = window.setTimeout(show, HINT.pause * 1000);
    };
    timer = window.setTimeout(show, HINT.after * 1000);
    return () => {
      window.clearTimeout(timer);
      setOn(false);
    };
  }, [active]);
  return on;
}

/**
 * One quiet sign for everything clickable in the room: a thin white frame on the thing under the mouse or with keyboard focus. Names are not written on the
 * picture. It lies over the picture, so it costs the 3D drawing nothing.
 */
export default function ClickSigns() {
  const { signs, hovered, used } = useSigns();
  const aimed = useAim();
  const { place, arrived } = useRoomFocus();
  const [focused, setFocused] = useState<string | null>(null);
  const hint = useHint(arrived && !isStop(place) && !used);

  const shown = (s: Sign) => s.id !== place && (s.id === hovered || s.id === aimed || s.id === focused || (hint && !!s.hint));
  useLayoutEffect(() => {
    const now = performance.now();
    for (const s of signs) {
      const p = parts(s.id);
      if (shown(s)) p.until = Infinity;
      else if (p.until === Infinity) p.until = now + FADE;
    }
    signTracker.place();
  });

  return (
    <div className="pointer-events-none absolute inset-0 z-[6] overflow-hidden">
      <svg className="absolute inset-0 size-full" aria-hidden="true">
        {signs.map((s) => (
          <path
            key={s.id}
            ref={(el) => void (parts(s.id).frame = el)}
            data-sign={s.id}
            className={`transition-opacity motion-reduce:transition-none ${shown(s) ? "opacity-100 duration-200" : "opacity-0 duration-500"}`}
            stroke="white"
            strokeWidth={1.75}
            style={{ filter: SHADE }}
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </svg>
      {signs.map(
        (s) =>
          s.press &&
          !s.repeat && (
            // for keyboards and screen readers; its name shows only when the focused thing itself is out of view
            <button
              key={s.id}
              type="button"
              ref={(el) => void (parts(s.id).button = el)}
              onClick={() => {
                signUsed();
                s.press?.();
              }}
              onFocus={(e) => e.target.matches(":focus-visible") && setFocused(s.id)}
              onBlur={() => setFocused(null)}
              className="sr-only data-[seen=false]:focus-visible:not-sr-only data-[seen=false]:focus-visible:absolute data-[seen=false]:focus-visible:bottom-24 data-[seen=false]:focus-visible:left-4 data-[seen=false]:focus-visible:rounded-full data-[seen=false]:focus-visible:bg-white data-[seen=false]:focus-visible:px-4 data-[seen=false]:focus-visible:py-2 data-[seen=false]:focus-visible:text-sm data-[seen=false]:focus-visible:text-[#3b352e] data-[seen=false]:focus-visible:outline-2 data-[seen=false]:focus-visible:outline-[#3b352e]"
            >
              {s.name}
            </button>
          ),
      )}
    </div>
  );
}
