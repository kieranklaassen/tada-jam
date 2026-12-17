// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { games } from './games'
import { cuts, Home } from './Home'

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('the wall of games', () => {
  it('hangs every game, named for a screen reader and with no word on it', () => {
    const { container } = render(<Home onOpen={() => {}} />)
    expect(screen.getAllByRole('button').map((frame) => frame.getAttribute('aria-label'))).toEqual(games.map((game) => game.cartridge.manifest.name))
    expect(container.textContent).toBe('')
  })

  it('opens the game whose picture is touched', () => {
    const opened: string[] = []
    render(<Home onOpen={(key) => void opened.push(key)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Bread Day' }))
    expect(opened).toEqual(['bread-day'])
  })

  it('cuts all four corners of every frame, and no two neighbours alike', () => {
    const all = games.map((_, place) => cuts(place))
    for (const path of all) expect(path.split(',')).toHaveLength(8)
    all.slice(1).forEach((path, n) => expect(path).not.toBe(all[n]))
  })
})
