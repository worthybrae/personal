import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getArtPiece } from '@/lib/art'
import { frameAt } from '@/lib/lava/lamp'
import { PALETTES } from '@/lib/lava/palettes'
import { getWaxes, mixedAt, pourWaxes } from '@/lib/lava/waxes'
import { ArtMedia } from '../LiveStream/ArtMedia'
import { LavaWaxes } from '../LavaExtras'

describe('LavaLamp', () => {
  afterEach(() => vi.restoreAllMocks())

  it('draws the lamp for the lava-lamp piece, and still renders without WebGL', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    render(<ArtMedia piece={getArtPiece('lava-lamp')!} />)
    expect(screen.getByRole('img', { name: /lava lamp/i }).tagName).toBe('CANVAS')
  })

  it('keeps each wax in its own half until they mix', () => {
    const apart = frameAt(1000, 0, 1.6)
    const mixed = frameAt(1000, 1, 1.6)
    for (let i = 0; i < 8; i++) {
      const y = apart.blobs[i * 4 + 1]
      const top = apart.blobs[i * 4 + 3] === 1
      expect(top ? y > 0.5 : y < 0.45).toBe(true)
      expect(Math.abs(mixed.blobs[i * 4 + 1] - 0.48)).toBeLessThanOrEqual(0.68 + 1e-6)
    }
  })

  it('mixes the waxes over time after they are poured', () => {
    const w = { top: 0, bottom: 1, pouredAt: 0 }
    expect(mixedAt(w, 0)).toBe(0)
    expect(mixedAt(w, 45_000)).toBeCloseTo(1 - Math.exp(-1))
    expect(mixedAt(w, 600_000)).toBeGreaterThan(0.99)
  })
})

describe('LavaWaxes', () => {
  it('pours the wax picked for the top or bottom', () => {
    act(() => pourWaxes(0, 1))
    render(<LavaWaxes />)
    const ocean = PALETTES.findIndex((p) => p.name === 'ocean')
    const gold = PALETTES.findIndex((p) => p.name === 'gold')
    fireEvent.click(screen.getAllByRole('button', { name: /ocean/i })[0])
    expect(getWaxes()).toMatchObject({ top: ocean, bottom: 1 })
    fireEvent.click(screen.getAllByRole('button', { name: /gold/i })[1])
    expect(getWaxes()).toMatchObject({ top: ocean, bottom: gold })
    expect(screen.getAllByRole('button', { name: /gold/i })[1]).toHaveAttribute('aria-pressed', 'true')
  })
})
