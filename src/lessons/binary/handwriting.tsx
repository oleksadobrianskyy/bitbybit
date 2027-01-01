import type { CSSProperties } from 'react';

/*
 * Handwriting: one-stroke SVG outlines that a pen draws (stroke-dashoffset).
 * Every glyph is drawn in strict order, about a third of a second per stroke.
 */
export const HW_STEP = 0.2;
export const HW_DUR = 0.34;

const HW: Record<string, string[]> = {
  '0': ['M30,10 C13,10 13,90 30,90 C47,90 47,10 30,10'],
  '1': ['M15,32 L31,12 L31,90'],
  '2': ['M13,30 C13,8 49,8 49,32 C49,55 15,64 12,90 L52,88'],
  '3': [
    'M14,22 C28,6 52,14 45,36 C41,50 27,49 27,49 C50,49 53,78 37,88 C24,96 12,86 12,72',
  ],
  '4': ['M44,90 L44,10 L9,66 L55,66'],
  '5': ['M48,12 L20,12 L16,46 C31,38 50,45 48,66 C46,90 17,92 11,74'],
  '6': ['M47,15 C27,10 14,42 14,63 C14,88 49,88 49,63 C49,47 18,45 15,60'],
  '7': ['M11,14 L52,14 L25,90'],
  '8': [
    'M30,47 C11,47 13,13 30,13 C47,13 49,47 30,47 C9,47 8,90 30,90 C52,90 51,47 30,47',
  ],
  '9': ['M47,55 C27,61 14,42 16,27 C18,11 48,11 46,38 C44,74 40,85 21,90'],
  '=': ['M12,42 L52,42', 'M12,64 L52,64'],
  '+': ['M32,28 L32,76', 'M12,52 L52,52'],
  '·': ['M29,52 L31,52'],
};

/** A pen keeps time: every glyph it writes starts one tick later than the previous one. */
export class Pen {
  time = 0;
  constructor(public writing: boolean) {}
  /** Start time for the next glyph, in seconds, or null when nothing is animated. */
  next(ticks = 1): number | null {
    if (!this.writing) return null;
    const start = this.time;
    this.time += ticks * HW_STEP;
    return start;
  }
  /** Reserves time for something that is not a glyph (a flight), and returns its start. */
  wait(seconds: number): number | null {
    if (!this.writing) return null;
    const start = this.time;
    this.time += seconds;
    return start;
  }
}

/** One handwritten character; `at` is the time the pen starts drawing it, or null to show it at once. */
export function Glyph({ ch, at = null }: { ch: string; at?: number | null }) {
  const strokes = HW[ch];
  if (!strokes) return <span className="hwt">{ch}</span>;
  return (
    <svg className="hwg" viewBox="0 0 60 100" aria-hidden="true">
      {strokes.map((d, i) => {
        const style: CSSProperties | undefined =
          at === null
            ? undefined
            : {
                strokeDasharray: '100 101',
                strokeDashoffset: 100,
                animation: `hwdraw ${HW_DUR}s ease ${(at + i * HW_DUR * 0.55).toFixed(2)}s forwards`,
              };
        return <path key={i} d={d} pathLength={100} style={style} />;
      })}
    </svg>
  );
}

/** A number written glyph by glyph with the given pen. */
export function Written({ text, pen }: { text: string | number; pen?: Pen }) {
  return (
    <>
      {[...String(text)].map((ch, i) => (
        <Glyph key={i} ch={ch} at={pen ? pen.next() : null} />
      ))}
    </>
  );
}
