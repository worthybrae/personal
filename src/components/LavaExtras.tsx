import { useState } from 'react';
import { css, wax } from '@/lib/lava/color';
import { shuffleWaxes, tintWax, useWaxes } from '@/lib/lava/waxes';

const monoFont = "'JetBrains Mono', 'Courier New', monospace";
const heading = 'text-xs tracking-[0.3em] uppercase mt-10 mb-3 opacity-40 text-left';
const text = 'text-[13px] leading-relaxed text-white/60 text-left';

/** The wheel of waxes as a slider's track: each hue at a bright shade. */
const TRACK = `linear-gradient(90deg, ${Array.from({ length: 13 }, (_, i) => css(wax(i / 12, 7))).join(', ')})`;

/** One wax's hue, 0 to 359 degrees round the wheel. */
function HueSlider({ label, hue, onHue }: { label: string; hue: number; onHue: (hue: number) => void }) {
  const steps = Array.from({ length: 10 }, (_, i) => `${css(wax(hue, i))} ${i * 10}% ${(i + 1) * 10}%`).join(', ');
  return (
    <label className="mt-5 block text-left">
      <span className="mb-2 flex items-baseline justify-between text-[11px] tracking-[0.25em] uppercase text-white/80" style={{ fontFamily: monoFont }}>
        {label}
        <span className="text-white/35 tracking-normal">{Math.round(hue * 360) % 360}°</span>
      </span>
      <span className="mb-2 block h-4 w-full rounded-sm" style={{ background: `linear-gradient(90deg, ${steps})` }} />
      <input
        type="range"
        min={0}
        max={359}
        value={Math.round(hue * 360) % 360}
        onChange={(e) => onHue(Number(e.target.value) / 360)}
        aria-label={`${label} wax hue`}
        className="lava-hue w-full"
        style={{ background: TRACK }}
      />
    </label>
  );
}

/** Pick the lamp's two waxes, any colour: one gathered at the top, one pooled at the bottom. */
export function LavaWaxes() {
  const waxes = useWaxes();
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
      <p className={text} style={{ fontFamily: monoFont }}>
        Two waxes of any colour, one at the top and one at the bottom. They pour in apart and mix the longer you watch.
        Shuffle pours a fresh random pair.
      </p>
      <HueSlider label="TOP" hue={waxes.top} onHue={(h) => tintWax('top', h)} />
      <HueSlider label="BOTTOM" hue={waxes.bottom} onHue={(h) => tintWax('bottom', h)} />
    </section>
  );
}

function Command({ text: line }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(line).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div className="flex items-center gap-3 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2">
      <code className="flex-1 overflow-x-auto whitespace-nowrap text-left text-[12px] text-white/80" style={{ fontFamily: monoFont }}>
        {line}
      </code>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 text-[10px] tracking-[0.2em] uppercase text-white/40 hover:text-white/90"
        style={{ fontFamily: monoFont }}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

/** How to get the lamp behind your own Claude Code chats. */
export function LavaInstall() {
  return (
    <section aria-labelledby="lava-install">
      <div id="lava-install" className={heading} style={{ fontFamily: monoFont }}>
        INSTALL
      </div>
      <div className="space-y-3" style={{ fontFamily: monoFont }}>
        <p className={text}>In a terminal session of Claude Code, run this and answer y to add the marketplace:</p>
        <Command text="/plugin install lava --marketplace worthybrae/lava-lamp" />
        <p className={text}>Or from a shell:</p>
        <Command text="claude plugin install lava --marketplace worthybrae/lava-lamp" />
        <p className={text}>
          In the Claude desktop app, click + next to the prompt box, then Plugins, then Add marketplace with{' '}
          <span className="text-white/80">worthybrae/lava-lamp</span>, then Add plugin.
        </p>
        <p className={text}>
          The lamp shows behind the chat in the desktop app, in sessions you start after installing, with two random waxes
          each chat. Type /lava for a new pair, /lava ocean 30 or /lava #ff7a1a to pick them, and /lava off to turn it off.
        </p>
      </div>
    </section>
  );
}
