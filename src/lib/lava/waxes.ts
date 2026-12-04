import { useSyncExternalStore } from 'react';
import { PALETTES } from './palettes';

/** The lamp's two waxes, as palette indexes, and when they were poured: they start apart and mix from then on. */
export interface Waxes {
  top: number;
  bottom: number;
  pouredAt: number;
}

/** How long the waxes take to mostly mix, in milliseconds: about two thirds mixed after this long. */
const MIXING = 45_000;

const randomPalette = (not?: number) => {
  for (;;) {
    const i = Math.floor(Math.random() * PALETTES.length);
    if (i !== not) return i;
  }
};

let waxes: Waxes = (() => {
  const top = randomPalette();
  return { top, bottom: randomPalette(top), pouredAt: Date.now() };
})();
const listeners = new Set<() => void>();

export function getWaxes(): Waxes {
  return waxes;
}

/** Pours fresh wax: the two picked, back apart. */
export function pourWaxes(top: number, bottom: number): void {
  waxes = { top, bottom, pouredAt: Date.now() };
  listeners.forEach((l) => l());
}

/** Pours a random pair of two different waxes. */
export function shuffleWaxes(): void {
  const top = randomPalette();
  pourWaxes(top, randomPalette(top));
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
