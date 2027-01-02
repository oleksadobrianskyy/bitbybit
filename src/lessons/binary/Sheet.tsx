import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Glyph, HW_STEP } from './handwriting';
import { sameTarget, type Part, type Solution, type Target } from './solution';

/** Rows of the notebook; a row is shown when the step that writes it has been reached. */
const ROW = {
  positions: 1,
  exponents: 2,
  powers: 3,
  products: 4,
  sum: 5,
} as const;
const FLY = 0.42;

export interface SheetInputs {
  part: Part;
  values: string[];
  wrong: number[];
  onChange(index: number, value: string): void;
}

export interface SheetPicks {
  missed: Target[];
  fixed: Target | null;
  disabled: boolean;
  onPick(target: Target): void;
}

interface SheetProps {
  solution: Solution;
  /** Last written row: 0 is the number, 5 is the sum. */
  shown: number;
  /** Row written with the pen in this render, or null when everything is already written. */
  writing: number | null;
  inputs?: SheetInputs;
  picks?: SheetPicks;
}

/** Start time of every element written in the current step, so that the pen goes strictly one after another. */
function plan(solution: Solution, row: number | null) {
  const n = solution.digits.length;
  const t = {
    digits: Array<number | null>(n).fill(null),
    base: null as number | null,
    positions: Array<number | null>(n).fill(null),
    eq: null as number | null,
    plus: Array<number | null>(n).fill(null),
    digitFly: Array<number | null>(n).fill(null),
    dot: Array<number | null>(n).fill(null),
    two: Array<number | null>(n).fill(null),
    expFly: Array<number | null>(n).fill(null),
    powerDigitFly: Array<number | null>(n).fill(null),
    powerDot: Array<number | null>(n).fill(null),
    powerFly: Array<number | null>(n).fill(null),
    productFly: Array<number | null>(n).fill(null),
    sum: null as number | null,
    sumBase: null as number | null,
  };
  let time = 0.15;
  const tick = (ticks = 1) => {
    const start = time;
    time += ticks * HW_STEP;
    return start;
  };
  const fly = () => {
    const start = time;
    time += FLY + 0.08;
    return start;
  };
  if (row === 0) {
    for (let i = 0; i < n; i++) t.digits[i] = tick();
    t.base = tick();
  } else if (row === 1) {
    /* the places are numbered from the right */
    for (let i = n - 1; i >= 0; i--) t.positions[i] = tick(1.5);
  } else if (row === 2) {
    t.eq = tick();
    for (let i = 0; i < n; i++) {
      if (i) t.plus[i] = tick();
      t.digitFly[i] = fly();
      t.dot[i] = tick();
      t.two[i] = tick();
      t.expFly[i] = fly();
    }
  } else if (row === 3) {
    t.eq = tick();
    for (let i = 0; i < n; i++) {
      if (i) t.plus[i] = tick();
      t.powerDigitFly[i] = fly();
      t.powerDot[i] = tick();
      t.powerFly[i] = fly();
    }
  } else if (row === 4) {
    t.eq = tick();
    for (let i = 0; i < n; i++) {
      if (i) t.plus[i] = tick();
      t.productFly[i] = fly();
    }
  } else if (row === 5) {
    t.eq = tick();
    t.sum = tick(String(solution.sum).length);
    t.sumBase = tick();
  }
  return t;
}

/**
 * Moves every element marked with data-fly from the element with the same data-src,
 * like a written number carried to its new place. Both stay on the sheet afterwards.
 */
function useFlights(root: React.RefObject<HTMLDivElement | null>, key: string) {
  useLayoutEffect(() => {
    const sheet = root.current;
    if (!sheet || !sheet.animate) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const animations: Animation[] = [];
    sheet.querySelectorAll<HTMLElement>('[data-fly]').forEach((target) => {
      const source = sheet.querySelector<HTMLElement>(
        `[data-src="${target.dataset.fly}"]`,
      );
      if (!source) return;
      const from = source.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      animations.push(
        target.animate(
          [
            {
              transform: `translate(${dx}px, ${dy}px)`,
              opacity: 0,
              offset: 0,
            },
            {
              transform: `translate(${dx}px, ${dy}px)`,
              opacity: 1,
              offset: 0.12,
            },
            { transform: 'none', opacity: 1 },
          ],
          {
            duration: FLY * 1000,
            delay: Number(target.dataset.delay || 0) * 1000,
            easing: 'cubic-bezier(.45,.05,.3,1)',
            fill: 'backwards',
          },
        ),
      );
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, [root, key]);
}

/** A number written in cells, one glyph per cell; `bare` writes small glyphs without cells (indices, exponents). */
function Cells({
  text,
  at,
  bare,
}: {
  text: string | number;
  at?: number | null;
  bare?: boolean;
}) {
  const glyphs = [...String(text)].map((ch, i) => (
    <Glyph key={i} ch={ch} at={at == null ? null : at + i * HW_STEP} />
  ));
  if (bare) return <span className="g">{glyphs}</span>;
  return (
    <>
      {glyphs.map((glyph, i) => (
        <span className="c" key={i}>
          {glyph}
        </span>
      ))}
    </>
  );
}

/** Number of cells in the longest line, with the margins of the sheet. */
function columns(solution: Solution): number {
  const n = solution.digits.length;
  const first = 1 + n + 1 + 1 + 3 * n + (n - 1);
  const products = solution.products.reduce(
    (total, value) => total + Math.max(2, String(value).length),
    0,
  );
  const indent = Math.min(n + 2, 10);
  const powers = solution.powers.reduce(
    (total, value) => total + 2 + Math.max(2, String(value).length),
    0,
  );
  const second = indent + 1 + powers + (n - 1);
  const third = indent + 1 + products + (n - 1) + 1 + 4;
  return Math.max(first, second, third) + 3;
}

/** Makes the cells smaller for long numbers, so the whole solution fits on the sheet. */
function useCellSize(
  calc: React.RefObject<HTMLDivElement | null>,
  cols: number,
) {
  const [cell, setCell] = useState<number | null>(null);
  useLayoutEffect(() => {
    const box = calc.current;
    if (!box) return;
    const fit = () =>
      setCell(Math.max(22, Math.min(28, Math.floor(box.clientWidth / cols))));
    fit();
    const observer = window.ResizeObserver ? new ResizeObserver(fit) : null;
    observer?.observe(box);
    return () => observer?.disconnect();
  }, [calc, cols]);
  return cell;
}

export function Sheet({ solution, shown, writing, inputs, picks }: SheetProps) {
  const root = useRef<HTMLDivElement>(null);
  const calc = useRef<HTMLDivElement>(null);
  const cell = useCellSize(calc, columns(solution));
  const n = solution.digits.length;
  const t = plan(solution, writing);
  useFlights(root, `${solution.binary}:${writing}:${shown}:${inputs?.part}`);

  const input = (part: Part, index: number, width: number) =>
    inputs?.part === part ? (
      <input
        className={`nb-in${inputs.wrong.includes(index) ? ' wrong' : ''}`}
        style={{ width: `calc(var(--cell) * ${width})` }}
        inputMode="numeric"
        autoComplete="off"
        aria-label={part === 'sum' ? 'Сума' : `Розряд ${index + 1}`}
        value={inputs.values[index] ?? ''}
        onChange={(event) => inputs.onChange(index, event.target.value)}
      />
    ) : null;

  const pick = (target: Target, content: ReactNode, className = '') => {
    if (!picks) return content;
    const state =
      picks.fixed && sameTarget(picks.fixed, target)
        ? ' fixed'
        : picks.missed.some((m) => sameTarget(m, target))
          ? ' missed'
          : '';
    return (
      <button
        type="button"
        className={`pick ${className}${state}`}
        disabled={picks.disabled}
        onClick={() => picks.onPick(target)}
      >
        {content}
      </button>
    );
  };

  const productWidth = Math.max(2, String(2 ** (n - 1)).length);
  const powerWidth = productWidth;
  const visible = (part: Part) => shown >= ROW[part] || inputs?.part === part;

  /* the second line starts under the first «=»; long lines wrap between terms */
  const indent = Math.min(n + 2, 10);
  const blank = (count: number) =>
    Array.from({ length: count }, (_, i) => (
      <span className="c" key={`b${i}`} />
    ));

  return (
    <div
      className="calc"
      ref={calc}
      style={
        cell ? ({ '--cell': `${cell}px` } as React.CSSProperties) : undefined
      }
    >
      <div className="paper sheet" ref={root}>
        <div className="nb">
          {/* номери розрядів над цифрами */}
          <div className="nb-row">
            <span className="c" />
            {solution.digits.map((_, i) => (
              <span className="c idx" key={i} data-src={`p${i}`}>
                {input('positions', i, 1) ??
                  (visible('positions') &&
                    pick(
                      { part: 'positions', index: i },
                      <Cells
                        text={solution.positions[i]}
                        at={t.positions[i]}
                        bare
                      />,
                      'small',
                    ))}
              </span>
            ))}
          </div>

          {/* число і його розгорнута форма */}
          <div className="nb-row">
            <span className="c" />
            {solution.digits.map((digit, i) => (
              <span className="c digit" key={i} data-src={`d${i}`}>
                <Glyph ch={String(digit)} at={t.digits[i]} />
              </span>
            ))}
            <span className="c base">
              <Glyph ch="2" at={t.base} />
            </span>
            {visible('exponents') && (
              <>
                <span className="c op">
                  <Glyph ch="=" at={writing === 2 ? t.eq : null} />
                </span>
                {solution.digits.map((digit, i) => (
                  <span className="term" key={i} data-src={`t${i}`}>
                    {i > 0 && (
                      <span className="c op">
                        <Glyph ch="+" at={writing === 2 ? t.plus[i] : null} />
                      </span>
                    )}
                    {input('exponents', i, 1) ?? (
                      <span
                        className="c digit"
                        data-src={`e${i}`}
                        data-fly={writing === 2 ? `d${i}` : undefined}
                        data-delay={t.digitFly[i] ?? undefined}
                      >
                        <Glyph ch={String(digit)} />
                      </span>
                    )}
                    <span className="c op dot">
                      <Glyph ch="·" at={t.dot[i]} />
                    </span>
                    <span className="c two" data-src={`w${i}`}>
                      <Glyph ch="2" at={t.two[i]} />
                      {inputs?.part !== 'exponents' && (
                        <span
                          className="exp"
                          data-fly={writing === 2 ? `p${i}` : undefined}
                          data-delay={t.expFly[i] ?? undefined}
                        >
                          {pick(
                            { part: 'exponents', index: i },
                            <Cells text={solution.exponents[i]} bare />,
                            'small',
                          )}
                        </span>
                      )}
                    </span>
                    {inputs?.part === 'exponents' && (
                      <span className="c expin">
                        {input('exponents', n + i, 1)}
                      </span>
                    )}
                  </span>
                ))}
              </>
            )}
          </div>

          {/* степені двійки */}
          {visible('powers') && (
            <div className="nb-row gap">
              {blank(indent)}
              <span className="c op">
                <Glyph ch="=" at={writing === 3 ? t.eq : null} />
              </span>
              {solution.digits.map((digit, i) => (
                <span className="term" key={i} data-src={`q${i}`}>
                  {i > 0 && (
                    <span className="c op">
                      <Glyph ch="+" at={writing === 3 ? t.plus[i] : null} />
                    </span>
                  )}
                  <span
                    className="c digit"
                    data-fly={writing === 3 ? `e${i}` : undefined}
                    data-delay={t.powerDigitFly[i] ?? undefined}
                  >
                    <Glyph ch={String(digit)} />
                  </span>
                  <span className="c op dot">
                    <Glyph ch="·" at={t.powerDot[i]} />
                  </span>
                  {input('powers', i, powerWidth) ?? (
                    <span
                      className="group two"
                      data-fly={writing === 3 ? `w${i}` : undefined}
                      data-delay={t.powerFly[i] ?? undefined}
                    >
                      {pick(
                        { part: 'powers', index: i },
                        <Cells text={solution.powers[i]} />,
                      )}
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* доданки і сума */}
          {visible('products') && (
            <div className="nb-row gap">
              {blank(indent)}
              <span className="c op">
                <Glyph ch="=" at={writing === 4 ? t.eq : null} />
              </span>
              {solution.digits.map((_, i) => (
                <span className="term" key={i}>
                  {i > 0 && (
                    <span className="c op">
                      <Glyph ch="+" at={writing === 4 ? t.plus[i] : null} />
                    </span>
                  )}
                  {input('products', i, productWidth) ?? (
                    <span
                      className="group"
                      data-fly={writing === 4 ? `q${i}` : undefined}
                      data-delay={t.productFly[i] ?? undefined}
                    >
                      {pick(
                        { part: 'products', index: i },
                        <Cells text={solution.products[i]} />,
                      )}
                    </span>
                  )}
                </span>
              ))}
              {visible('sum') && (
                <>
                  <span className="c op">
                    <Glyph ch="=" at={writing === 5 ? t.eq : null} />
                  </span>
                  {input('sum', 0, Math.max(3, String(2 ** n - 1).length)) ?? (
                    <>
                      <span className="group res">
                        {pick(
                          { part: 'sum' },
                          <Cells text={solution.sum} at={t.sum} />,
                        )}
                      </span>
                      <span className="c base res">
                        <Glyph ch="1" at={t.sumBase} />
                        <Glyph
                          ch="0"
                          at={t.sumBase == null ? null : t.sumBase + HW_STEP}
                        />
                      </span>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
