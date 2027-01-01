import { HEART, ROUNDS, WORD } from "./ink";
import css from "./Peony.module.css";

/** colour of each round at its foot and at its edge, from the leaves to the middle */
const COLORS = [
  ["#a9bf9f", "#c3d3b8"],
  ["#eab3b1", "#fae3dd"],
  ["#e7a8a9", "#f8d8d3"],
  ["#e39fa2", "#f5ccc8"],
  ["#dd9298", "#f2c0be"],
  ["#d6868f", "#eeb3b3"],
];

/**
 * A peony that opens slowly while the room loads. Part of the page's HTML and moved by CSS alone, so
 * no script is needed. The movement is slow and soft on purpose: the graphics card is busy with the
 * 3D room at the same time, and a frame that comes late does not show.
 */
export default function Peony() {
  return (
    <div className={css.peony} aria-hidden="true">
      <div className={css.flower}>
        {ROUNDS.map((petals, i) => (
          <svg key={i} className={`${css.round} ${css[`round${i}`]}`} viewBox="-155 -155 310 310">
            <defs>
              <radialGradient id={`peony-${i}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={[150, 118, 96, 74, 52, 32][i]}>
                <stop offset="0.25" stopColor={COLORS[i][0]} />
                <stop offset="1" stopColor={COLORS[i][1]} />
              </radialGradient>
            </defs>
            {i === ROUNDS.length - 1 && <circle r="13" fill={COLORS[i][0]} />}
            {petals.map(({ shape, line }, k) => (
              <g key={k}>
                <path d={shape} fill={`url(#peony-${i})`} />
                <path className={css.line} d={line} />
              </g>
            ))}
            {i === ROUNDS.length - 1 && (
              <>
                <path className={css.line} d={HEART.stems} />
                <path className={css.gold} d={HEART.dots} />
              </>
            )}
          </svg>
        ))}
      </div>
      <svg className={css.word} viewBox={`-2 -56 ${WORD.width} 78`}>
        <path d={WORD.line} />
      </svg>
    </div>
  );
}
