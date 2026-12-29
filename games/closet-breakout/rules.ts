// What the owner may want to change, in one place and by name. The answers
// behind the values are in ART.md: a wrong closet means running, the right one
// is slightly different, it leads to twice as many, caught means that level
// again, and it gets harder.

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
  { id: 'cottage', levels: [['portrait', 'large'], ['odd', 'large'], ['odd', 'middling'], ['odd', 'middling'], ['odd', 'middling']] },
  { id: 'farmhouse', levels: [['portrait', 'middling'], ['odd', 'middling'], ['still', 'small'], ['pattern', 'large'], ['odd', 'small']] },
  { id: 'inn', levels: [['portrait', 'middling'], ['still', 'small'], ['twins', 'large'], ['odd', 'small'], ['pattern', 'middling']] },
  { id: 'manor', levels: [['portrait', 'small'], ['odd', 'small'], ['twins', 'middling'], ['still', 'small'], ['twins', 'large']] },
  { id: 'castle', levels: [['portrait', 'small'], ['odd', 'small'], ['twins', 'small'], ['pattern', 'small'], ['twins', 'middling']] },
]

/** What the goat wears, in the order a stumble costs it. When the last is gone the goat is caught. */
export const CLOTHES = ['hat', 'coat', 'trousers'] as const

/** What being caught means: this many levels back. 0 is that level again, laid out anew. */
export const CAUGHT_GOES_BACK = 0

/** The share of the wrong closets that may stand open a crack at once from bleating, rounded up; none in a room of two. */
export const BLEAT_SHARE = 0.25

/** Where one closet never stirs: each of the others waits between this many seconds, and never longer. The first time, all of them stir together. */
export const STIR = { first: 2.1, from: 1.5, to: 3.9 } as const

/** The run: how many things lie in the corridor at each level, how fast the goat runs, and how far apart they lie at least. */
export const RUN = { things: [3, 4, 5, 6, 7], speed: 500, apart: 520, spread: 200, lead: 760 } as const
