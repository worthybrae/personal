import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getArtPiece } from '@/lib/art'
import { frameAt } from '@/lib/lava/lamp'
import { wax } from '@/lib/lava/color'
import { getWaxes, mixedAt, pourWaxes } from '@/lib/lava/waxes'
import { ArtMedia } from '../LiveStream/ArtMedia'
import { LavaInstall, LavaWaxes } from '../LavaExtras'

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

describe('lava colours', () => {
  it('gives every hue ten shades, darkest first, on screen', () => {
    for (let h = 0; h < 1; h += 1 / 36) {
      const shades = Array.from({ length: 10 }, (_, i) => wax(h, i))
      shades.flat().forEach((v) => expect(v).toBeGreaterThanOrEqual(0))
      shades.flat().forEach((v) => expect(v).toBeLessThanOrEqual(1))
      const light = shades.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b)
      for (let i = 1; i < 10; i++) expect(light[i]).toBeGreaterThan(light[i - 1])
    }
  })
})

describe('LavaWaxes', () => {
  it('turns a wax to the hue picked, and Shuffle pours a pair apart', () => {
    act(() => pourWaxes(0.1, 0.6))
    render(<LavaWaxes />)
    fireEvent.change(screen.getByRole('slider', { name: /top wax hue/i }), { target: { value: '200' } })
    expect(getWaxes().top).toBeCloseTo(200 / 360)
    expect(getWaxes().bottom).toBeCloseTo(0.6)
    fireEvent.click(screen.getByRole('button', { name: /shuffle/i }))
    const { top, bottom } = getWaxes()
    const gap = Math.abs(top - bottom)
    expect(Math.min(gap, 1 - gap)).toBeGreaterThan(0.19)
  })

  it('shows how to install the lamp from its marketplace', () => {
    render(<LavaInstall />)
    expect(screen.getByText('/plugin install lava --marketplace worthybrae/lava-lamp')).toBeInTheDocument()
  })
})
