// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppHome, wantsAppHome } from './AppHome'
import type { JamGame } from './contract'
import { PREFS_KEY } from './prefs'

// The app's home: every game and demo is a picture in one sideways row, the
// dock names each shelf, and what a grown-up sets is behind a held button.

const game = (key: string, name: string, ageBand: [number, number]): JamGame => ({
  emoji: '🧪',
  cartridge: { manifest: { key, name, ageBand, permissions: [] }, Mount: () => null },
})
const GAMES = [game('ant-hill', 'Ant Hill', [9, 12]), game('bubble-bath', 'Bubble Bath', [2, 4]), game('cloud-kitchen', 'Cloud Kitchen', [4, 7])]

const demo = (key: string, name: string, extra: object = {}) => ({ key, name, emoji: '🎲', ages: [3, 7], pitch: 'A pitch.', question: 'A question?', ...extra })
function serveCatalog(demos: object[] | null) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => (demos ? { ok: true, json: async () => ({ groups: [{ id: 'g', title: 'Building', testing: 'T.', demos }] }) } : { ok: false })),
  )
}

async function openHome(props: Partial<Parameters<typeof AppHome>[0]> = {}) {
  render(<AppHome games={GAMES} onPick={() => {}} onPickDemo={() => {}} {...props} />)
  await act(async () => {})
}
const names = (list: string) => within(screen.getByRole('list', { name: list })).getAllByRole('button').map((button) => button.querySelector('.app-tile-name')!.textContent)
const dock = () => within(screen.getByRole('navigation', { name: 'Shelves' })).getAllByRole('button').map((button) => button.querySelector('.app-dock-label')!.textContent)

describe('the app home', () => {
  beforeEach(() => {
    window.localStorage.clear()
    // Reduced motion: a picked picture opens its game at once.
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    serveCatalog(null)
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows the games for the age on their shelves and the rest after them, hiding none', async () => {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ childAge: 4 }))
    await openHome()
    expect(names('Just arrived')).toEqual(['Bubble Bath', 'Cloud Kitchen'])
    expect(names('Made for other ages')).toEqual(['Ant Hill'])
    expect(dock()).toEqual(['New', 'Other ages'])
  })

  it('opens the game whose picture is touched', async () => {
    const onPick = vi.fn()
    await openHome({ onPick })
    fireEvent.click(within(screen.getByRole('list', { name: 'Just arrived' })).getByRole('button', { name: /Cloud Kitchen/ }))
    expect(onPick).toHaveBeenCalledWith('cloud-kitchen')
  })

  it('has every demo too, says which are first versions, and opens one by its key', async () => {
    serveCatalog([demo('sock-race', 'Sock Race'), demo('pond', 'Pond', { game: 'bubble-bath' })])
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ childAge: null }))
    const onPickDemo = vi.fn()
    await openHome({ onPickDemo })
    expect(names('Just arrived')).toEqual(['Ant Hill', 'Bubble Bath', 'Cloud Kitchen', 'Sock Race', 'Pond'])
    fireEvent.click(screen.getByRole('button', { name: 'Pond, first version' }))
    expect(onPickDemo).toHaveBeenCalledWith('pond')
  })

  it('opens the grown-ups’ sheet only for a held press, and keeps the age chosen there', async () => {
    vi.useFakeTimers()
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ childAge: 4, language: 'nl', theme: 'boring' }))
    await openHome()
    const hold = screen.getByRole('button', { name: 'For grown-ups, hold' })
    fireEvent.pointerDown(hold)
    act(() => vi.advanceTimersByTime(300))
    fireEvent.pointerUp(hold)
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.pointerDown(hold)
    act(() => vi.advanceTimersByTime(1000))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'For grown-ups' })).getByLabelText('age 10'))
    expect(JSON.parse(window.localStorage.getItem(PREFS_KEY)!)).toEqual({ childAge: 10, language: 'nl', theme: 'boring' })
    expect(names('Just arrived')).toEqual(['Ant Hill'])
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('finds a game by a word at any age, and offers the way back when nothing is found', async () => {
    vi.useFakeTimers()
    await openHome()
    fireEvent.pointerDown(screen.getByRole('button', { name: 'For grown-ups, hold' }))
    act(() => vi.advanceTimersByTime(1000))
    const search = screen.getByRole('searchbox')
    fireEvent.change(search, { target: { value: 'ant' } })
    expect(names('Found')).toEqual(['Ant Hill'])
    fireEvent.change(search, { target: { value: 'zzz' } })
    expect(screen.queryByRole('list', { name: 'Found' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Show all games' }))
    expect(screen.getByRole('list', { name: 'Just arrived' })).toBeTruthy()
  })
})

describe('when the app home is shown', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    window.history.replaceState(null, '', '/')
  })

  it('is shown inside the app, for ?app, and nowhere else', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
    expect(wantsAppHome()).toBe(false)
    window.history.replaceState(null, '', '/?app')
    expect(wantsAppHome()).toBe(true)
    window.history.replaceState(null, '', '/')
    vi.stubGlobal('tadaNative', { haptics: false, haptic() {}, felt() {} })
    expect(wantsAppHome()).toBe(true)
  })

  it('is shown when the jam was opened from the home screen', () => {
    window.matchMedia = vi.fn((query: string) => ({ matches: query === '(display-mode: standalone)' })) as unknown as typeof window.matchMedia
    expect(wantsAppHome()).toBe(true)
  })
})
