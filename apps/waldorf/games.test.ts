import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findGame, games, keyOf, pictureOf } from './games'

// The rule for the list: the repo's own word on where a game came from says
// Waldorf. For a game that grew from one of the lab's demos the word is the
// demo's `basedOn`. Three games never were a demo and are named here.

const ROOT = join(import.meta.dirname, '../..')
const PROTOS = join(ROOT, 'lab/arcade/protos')
const NEVER_A_DEMO = ['dark-garden', 'mother-holle', 'something-in-the-shoe']

const catalog = readFileSync(join(ROOT, 'lab/arcade/catalog.ts'), 'utf8')
const grewInto = (demo: string) => catalog.match(new RegExp(`key: '${demo}',[^\\n]*\\bgame: '([^']+)'`))?.[1] ?? demo

const waldorfDemos = readdirSync(PROTOS).filter((key) => /basedOn:\s*'[^\n]*waldorf/i.test(readFileSync(join(PROTOS, key, 'index.ts'), 'utf8')))
const keys = games.map(keyOf)

describe('the Waldorf games', () => {
  it('are the games of every demo made after Waldorf, and three that never were a demo', () => {
    expect([...keys].sort()).toEqual([...waldorfDemos.map(grewInto), ...NEVER_A_DEMO].sort())
  })

  it('each have a picture to hang on the wall', () => {
    expect(keys.filter((key) => !pictureOf(key))).toEqual([])
  })

  it('leave the rest of the jam out', () => {
    expect(findGame('bread-day')).toBeDefined()
    expect(findGame('fruit-slicer')).toBeUndefined()
  })
})
