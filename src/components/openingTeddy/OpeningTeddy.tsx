import type { ReactNode } from "react";
import { INK, VIEW } from "./ink";
import css from "./story.module.css";
import look from "../OpeningScreen.module.css";

/**
 * A teddy walks along with a balloon, loses it, leaps after it, catches it and skips on with joy.
 * It never stops walking, so the round has no visible beginning or end.
 * Every moving part is its own layer and only transform and opacity are animated: the browser then
 * keeps the story smooth even while the page is busy preparing the 3D room.
 */

type Drawing = { paper?: string; wash?: string; solid?: string; line?: string };

/** The paper colour inside a shape hides the lines of whatever stands behind it. */
const Ink = ({ paper, wash, solid, line }: Drawing) => (
  <>
    {paper && <path className={look.paper} d={paper} />}
    {wash && <path className={look.wash} d={wash} />}
    {(solid || line) && <path d={`${solid ?? ""}${line ?? ""}`} />}
  </>
);

const Layer = ({ name = "", width = VIEW.width, children }: { name?: string; width?: number; children: ReactNode }) => (
  <svg className={`${look.layer} ${name}`} viewBox={`0 0 ${width} ${VIEW.height}`} style={width === VIEW.width ? undefined : { width: `${(100 * width) / VIEW.width}%` }}>
    {children}
  </svg>
);

export default function OpeningTeddy() {
  return (
    <div className={look.stage} aria-hidden="true">
      <div className={look.horizon}>
        <Layer name={css.ground} width={VIEW.width * 2}>
          <Ink {...INK.ground} />
        </Layer>
      </div>
      <div className={`${look.group} ${css.bear}`}>
        <Layer name={css.farArm}>
          <Ink {...INK.farArm} />
        </Layer>
        <Layer name={css.farLeg}>
          <Ink {...INK.farLeg} />
        </Layer>
        <Layer>
          <Ink {...INK.tail} />
          <Ink {...INK.body} />
        </Layer>
        <Layer name={css.leg}>
          <Ink {...INK.leg} />
        </Layer>
        <div className={`${look.group} ${css.head}`}>
          <Layer>
            <Ink {...INK.farEar} />
            <Ink {...INK.head} />
            <Ink {...INK.nose} />
            <Ink {...INK.ear} />
          </Layer>
          <Layer name={css.eyeOpen}>
            <Ink {...INK.eyeOpen} />
          </Layer>
          <Layer name={css.eyeHappy}>
            <Ink {...INK.eyeHappy} />
          </Layer>
          <Layer name={css.joy}>
            <Ink {...INK.joy} />
          </Layer>
        </div>
        <Layer>
          <Ink {...INK.collar} />
        </Layer>
      </div>
      <Layer name={css.balloon}>
        <Ink {...INK.balloon} />
      </Layer>
      {/* the arm again takes part in the bear's own movement, but in front of the string */}
      <div className={`${look.group} ${css.bear}`}>
        <Layer name={css.arm}>
          <Ink {...INK.arm} />
        </Layer>
      </div>
      <Layer>
        <Ink {...INK.word} />
      </Layer>
      <Layer name={css.dot1}>
        <Ink {...INK.dot1} />
      </Layer>
      <Layer name={css.dot2}>
        <Ink {...INK.dot2} />
      </Layer>
      <Layer name={css.dot3}>
        <Ink {...INK.dot3} />
      </Layer>
    </div>
  );
}
