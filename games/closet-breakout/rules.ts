// What the owner may want to change, in one place and by name. The answers
// behind the values are in ART.md: a wrong closet means running, the right one
// is slightly different, it leads to twice as many, being caught loses the
// house, no two rooms are laid out alike, and it gets harder.

/** How a room asks which closet is the different one (ART.md, "The designed order"). */
export type Asking = 'portrait' | 'odd' | 'still' | 'twins' | 'pattern'
/** How large the difference is. A room of `still` has none that is drawn. */
export type Size = 'large' | 'middling' | 'small'

/** How many closets stand in each level. Each is twice the one before. */
export const CLOSETS = [2, 4, 8, 16, 32] as const
export const LEVELS = CLOSETS.length

type Ask = readonly [Asking, Size]
/** The houses in their order, easiest first, with what each of their levels asks. The ids are saved: never rename one that has shipped. */
export const HOUSES: readonly { id: string; levels: readonly [Ask, Ask, Ask, Ask, Ask] }[] = [
  { id: 'cottage', levels: [['portrait', 'large'], ['odd', 'middling'], ['odd', 'middling'], ['odd', 'small'], ['odd', 'small']] },
  { id: 'farmhouse', levels: [['portrait', 'middling'], ['odd', 'small'], ['still', 'small'], ['pattern', 'middling'], ['odd', 'small']] },
  { id: 'inn', levels: [['portrait', 'middling'], ['still', 'small'], ['twins', 'middling'], ['odd', 'small'], ['pattern', 'middling']] },
  { id: 'manor', levels: [['portrait', 'small'], ['odd', 'small'], ['twins', 'small'], ['still', 'small'], ['twins', 'middling']] },
  { id: 'castle', levels: [['portrait', 'small'], ['still', 'small'], ['twins', 'small'], ['pattern', 'small'], ['twins', 'small']] },
]

/** How often a room after the first asks what the next house would ask there, so that nobody knows what is coming. */
export const BOLD = 0.4
/** How often a floor has a hole in it, where there is room for one. The goat leaps it by itself. */
export const HOLED = 0.5

/** What the goat wears, in the order a stumble costs it. When the last is gone the goat is caught, and the house is lost: out in the night, and in again at two closets. */
export const CLOTHES = ['hat', 'coat', 'trousers'] as const

/** How many lost pieces come back with each right closet. What is not back stays lost in the next room. */
export const COMES_BACK = 1

/** The share of the wrong closets that may stand open a crack at once from bleating, rounded up; none in a room of two. */
export const BLEAT_SHARE = 0.25

/** Where one closet never stirs: each of the others waits between this many seconds, and never longer. The first time, all of them stir together. */
export const STIR = { first: 2.1, from: 1.5, to: 3.9 } as const

/**
 * The run. `things` is how many lie in the way at each level; `speed` is in units a second at each level, with `each` more
 * for every house; what comes next is `apart` seconds further on, and up to `spread` more. A hole takes `hole` seconds to
 * run over, and `wider` more at each level. Holes begin in the second room or the second house, lamps one later.
 */
export const RUN = { things: [4, 5, 6, 7, 8], speed: [500, 540, 580, 620, 660], each: 20, apart: 1.05, spread: 0.45, lead: 800, hole: 0.25, wider: 0.025 } as const
export const speedOf = (house: number, level: number): number => RUN.speed[level] + RUN.each * house
