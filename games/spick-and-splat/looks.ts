// What a runner is made of: the four choices a child makes at the start, and
// who else runs. Plain numbers and names, no picture.

export const FACES = 5, HAIRS = 6, CLOTHES = 6, WORN = 6
export type Look = { face: number; hair: number; clothes: number; worn: number }
export type Part = keyof Look
export const COUNTS: Readonly<Record<Part, number>> = { face: FACES, hair: HAIRS, clothes: CLOTHES, worn: WORN }
export const PARTS: readonly Part[] = ['face', 'hair', 'clothes', 'worn']

export type Who = 'child' | 'pig' | 'parrot' | 'cat'
export type RivalKind = Exclude<Who, 'child'>
/** The three the iPad runs, from the easiest to beat to the hardest. */
export const RIVALS: readonly RivalKind[] = ['pig', 'parrot', 'cat']

/** The next one of a part, round and round. */
export const following = (look: Look, part: Part): number => (look[part] + 1) % COUNTS[part]

/** The rivals come as they are. The parrot has her clothes from the child she runs against. */
export function lookOf(who: Who, child: Look): Look {
  if (who === 'child') return child
  if (who === 'pig') return { face: 0, hair: 1, clothes: 1, worn: 2 }
  if (who === 'cat') return { face: 0, hair: 3, clothes: 2, worn: 1 }
  return { face: 0, hair: 2, clothes: child.clothes, worn: child.worn }
}
