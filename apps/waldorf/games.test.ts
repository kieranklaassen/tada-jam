import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findGame, games, keyOf, pictureOf } from './games'

// The rule for the list: the repo's own word on where a game came from says
// Waldorf. For a game that grew from one of the lab's demos the word is the
// demo's `basedOn`. Three games never were a demo and are named here, and so
// is the one the owner's "only the Waldorf games" leaves out: pegs of neon in
// an arcade cabinet, whose demo names Waldorf for its five-note tunes alone.

const ROOT = join(import.meta.dirname, '../..')
const PROTOS = join(ROOT, 'lab/arcade/protos')
const NEVER_A_DEMO = ['dark-garden', 'mother-holle', 'something-in-the-shoe']
const LEFT_OUT = ['glow-pegs']

const catalog = readFileSync(join(ROOT, 'lab/arcade/catalog.ts'), 'utf8')
const grewInto = (demo: string) => catalog.match(new RegExp(`key: '${demo}',[^\\n]*\\bgame: '([^']+)'`))?.[1] ?? demo

const waldorfDemos = readdirSync(PROTOS).filter((key) => /basedOn:\s*['"`][^\n]*waldorf/i.test(readFileSync(join(PROTOS, key, 'index.ts'), 'utf8')))
const keys = games.map(keyOf)
// The demos themselves, which the owner asked for beside the games they became.
const old = waldorfDemos.filter((key) => !LEFT_OUT.includes(key)).map((key) => `old-${key}`)

describe('the Waldorf games', () => {
  it('are the games of every demo made after Waldorf but one, those demos as they were, and three games that never were a demo', () => {
    expect([...keys].sort()).toEqual([...waldorfDemos.map(grewInto).filter((key) => !LEFT_OUT.includes(key)), ...NEVER_A_DEMO, ...old].sort())
  })

  it('each have a picture to hang on the wall, and no other game has one', () => {
    expect(keys.filter((key) => !pictureOf(key))).toEqual([])
    expect(readdirSync(join(import.meta.dirname, 'covers')).sort()).toEqual(keys.map((key) => `${key}.webp`).sort())
  })

  it('leave the rest of the jam out', () => {
    expect(findGame('bread-day')).toBeDefined()
    expect(findGame('fruit-slicer')).toBeUndefined()
  })

  // iOS can end the process that draws at any instant. A draw in the moment before the page is told throws, and the
  // game's loop is over: an empty screen until the child goes home.
  it('ask whether the WebGL context is lost before they draw with it', () => {
    const drawing = keys.filter((key) => !old.includes(key)).flatMap((key) => readdirSync(join(ROOT, 'games', key), { recursive: true, encoding: 'utf8' }).map((file) => join('games', key, file)))
      .filter((file) => /(?<!\.test)\.tsx?$/.test(file) && readFileSync(join(ROOT, file), 'utf8').includes('renderer.render('))
    expect(drawing.length).toBeGreaterThan(4)
    expect(drawing.filter((file) => !readFileSync(join(ROOT, file), 'utf8').includes('isContextLost()'))).toEqual([])
  })

  it('come in by name, never through a file of the jam that takes in every folder', () => {
    const seen = new Set<string>()
    const read = (file: string) => {
      if (seen.has(file)) return
      seen.add(file)
      // An `import type` is gone from the build.
      for (const [, spec] of readFileSync(file, 'utf8').matchAll(/^(?:import|export) (?!type\b).*\bfrom '(\.[^']+)'/gm)) {
        const target = ['', '.ts', '.tsx', '/index.ts'].map((end) => join(file, '..', spec) + end).find((path) => /\.tsx?$/.test(path) && existsSync(path))
        if (target && !target.startsWith(join(ROOT, 'games'))) read(target)
      }
    }
    read(join(import.meta.dirname, 'main.tsx'))
    const files = [...seen].map((file) => relative(ROOT, file))
    expect(files).toContain('harness/JamShell.tsx')
    const wide = files.filter((file) => file !== 'apps/waldorf/games.ts' && readFileSync(join(ROOT, file), 'utf8').includes('import.meta.glob'))
    expect(wide).toEqual([])
  })
})
