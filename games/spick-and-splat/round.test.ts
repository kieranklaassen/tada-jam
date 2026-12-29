import { describe, expect, it } from 'vitest'
import { OpeningRound, PATIENCE, type Beat } from './round'

const at = (x: number) => () => ({ x, y: 10 })
const beats: Beat[] = [{ wait: 0.2, from: at(10) }, { wait: 0.2, from: at(20), to: at(80), carry: 0.5 }]
const played = (list: readonly Beat[]) => {
  const sent: string[] = []
  const round = new OpeningRound(list, { down: () => sent.push('down'), move: () => sent.push('move'), up: () => sent.push('up'), cancel: () => sent.push('cancel') })
  return { sent, round }
}

describe('the round the game plays by itself', () => {
  it('stopped at any moment, lets go and does nothing more', () => {
    for (let stop = 0; stop < 4; stop += 0.05) {
      const { sent, round } = played(beats)
      for (let t = 0; t < stop; t += 0.05) round.advance(0.05, t * 1000)
      round.stop()
      const count = sent.length
      expect(round.active).toBe(false)
      expect(round.hand).toBe(null)
      expect(sent.filter((one) => one === 'down').length).toBe(sent.filter((one) => one === 'up' || one === 'cancel').length)
      round.advance(5, 9000)
      expect(sent.length).toBe(count)
    }
  })
  it('gives up when what it waits for never comes', () => {
    const { sent, round } = played([{ wait: 0, ready: () => false, from: at(1) }])
    for (let t = 0; t < PATIENCE + 1; t += 0.1) round.advance(0.1, t * 1000)
    expect(round.active).toBe(false)
    expect(sent).toEqual([])
  })
})
