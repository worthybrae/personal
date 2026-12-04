import { useSyncExternalStore } from 'react';

/** The lamp's two waxes, as hues in turns round the colour wheel (0 to 1), and when they were poured: they start apart and mix from then on. */
export interface Waxes {
  top: number;
  bottom: number;
  pouredAt: number;
}

/** How long the waxes take to mostly mix, in milliseconds: about two thirds mixed after this long. */
const MIXING = 45_000;

/** A second hue at least a fifth of the wheel from `hue`, so the two waxes never look alike. */
const awayFrom = (hue: number) => (hue + 0.2 + Math.random() * 0.6) % 1;

let waxes: Waxes = (() => {
  const top = Math.random();
  return { top, bottom: awayFrom(top), pouredAt: Date.now() };
})();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

export function getWaxes(): Waxes {
  return waxes;
}

/** Pours fresh wax of these two hues: back apart, to mix again. */
export function pourWaxes(top: number, bottom: number): void {
  waxes = { top, bottom, pouredAt: Date.now() };
  changed();
}

/** Changes one wax's hue where it is, without pouring it again. */
export function tintWax(which: 'top' | 'bottom', hue: number): void {
  waxes = { ...waxes, [which]: hue };
  changed();
}

/** Pours two random waxes. */
export function shuffleWaxes(): void {
  const top = Math.random();
  pourWaxes(top, awayFrom(top));
}

export function subscribeWaxes(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useWaxes(): Waxes {
  return useSyncExternalStore(subscribeWaxes, getWaxes);
}

/** How far the waxes have mixed by `now`: 0 apart, nearing 1 mixed. */
export function mixedAt(w: Waxes, now: number): number {
  return 1 - Math.exp(-Math.max(0, now - w.pouredAt) / MIXING);
}
