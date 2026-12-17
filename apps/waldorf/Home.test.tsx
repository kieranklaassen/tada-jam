// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { games } from './games'
import { cuts, frames, Home } from './Home'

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
    expect(screen.getAllByRole('button').map((frame) => frame.getAttribute('aria-label'))).toEqual(frames.map((frame) => frame.name))
    expect(frames.filter((frame) => frame.route.startsWith('play/'))).toHaveLength(games.length)
    expect(container.textContent).toBe('')
  })

  it('opens the game whose picture is touched', () => {
    const opened: string[] = []
    render(<Home onOpen={(key) => void opened.push(key)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Bread Day' }))
    expect(opened).toEqual(['play/bread-day'])
  })

  it('hangs the first Advent Market right after the one it grew into, and opens it from the lab', () => {
    const at = frames.findIndex((frame) => frame.route === 'play/advent-market')
    expect(frames[at + 1]).toMatchObject({ route: 'demo/advent-market', name: 'Advent Market, the first one' })
    expect(frames[at + 1]?.picture).toBeDefined()
    const opened: string[] = []
    render(<Home onOpen={(key) => void opened.push(key)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Advent Market, the first one' }))
    expect(opened).toEqual(['demo/advent-market'])
  })

  it('cuts all four corners of every frame, and no two neighbours alike', () => {
    const all = frames.map((_, place) => cuts(place))
    for (const path of all) expect(path.split(',')).toHaveLength(8)
    all.slice(1).forEach((path, n) => expect(path).not.toBe(all[n]))
  })
})
