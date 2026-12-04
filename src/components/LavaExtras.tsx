import { PALETTES, type Rgb } from '@/lib/lava/palettes';
import { pourWaxes, shuffleWaxes, useWaxes } from '@/lib/lava/waxes';

const monoFont = "'JetBrains Mono', 'Courier New', monospace";
const heading = 'text-xs tracking-[0.3em] uppercase mt-10 mb-3 opacity-40 text-left';
const css = ([r, g, b]: Rgb) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;

/** One wax as a strip of its shades, darkest to brightest, in hard steps like the lamp. */
function Swatch({ index, chosen, onPick }: { index: number; chosen: boolean; onPick: () => void }) {
  const p = PALETTES[index];
  const steps = p.wax.map((c, i) => `${css(c)} ${i * 10}% ${(i + 1) * 10}%`).join(', ');
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={chosen}
      className={`flex flex-col gap-1.5 rounded-md border p-1.5 text-left transition-colors ${
        chosen ? 'border-white/60' : 'border-white/10 hover:border-white/30'
      }`}
    >
      <span className="block h-5 w-full rounded-sm" style={{ background: `linear-gradient(90deg, ${steps})` }} />
      <span
        className={`text-[10px] tracking-[0.2em] uppercase ${chosen ? 'text-white/90' : 'text-white/45'}`}
        style={{ fontFamily: monoFont }}
      >
        {p.name}
      </span>
    </button>
  );
}

/** Pick the lamp's two waxes: one gathered at the top, one pooled at the bottom. */
export function LavaWaxes() {
  const waxes = useWaxes();
  const rows = [
    { label: 'TOP', chosen: waxes.top, pick: (i: number) => pourWaxes(i, waxes.bottom) },
    { label: 'BOTTOM', chosen: waxes.bottom, pick: (i: number) => pourWaxes(waxes.top, i) },
  ];
  return (
    <section aria-labelledby="lava-waxes">
      <div className="flex items-baseline justify-between">
        <div id="lava-waxes" className={heading} style={{ fontFamily: monoFont }}>
          THE WAXES
        </div>
        <button
          type="button"
          onClick={shuffleWaxes}
          className="text-[10px] tracking-[0.2em] uppercase text-white/40 hover:text-white/90"
          style={{ fontFamily: monoFont }}
        >
          Shuffle
        </button>
      </div>
      <p className="text-[13px] leading-relaxed text-white/60 text-left" style={{ fontFamily: monoFont }}>
        Six waxes, two at a time. Pick one for the top and one for the bottom: they pour in apart and mix the longer you
        watch.
      </p>
      {rows.map((row) => (
        <div key={row.label} className="mt-5">
          <div className="mb-2 text-[11px] tracking-[0.25em] uppercase text-white/80 text-left" style={{ fontFamily: monoFont }}>
            {row.label}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {PALETTES.map((p, i) => (
              <Swatch key={p.name} index={i} chosen={row.chosen === i} onPick={() => row.pick(i)} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
