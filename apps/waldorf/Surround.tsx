// The black frame with its corners cut off, over the home page and every game.
// Four edges, each with one corner on it, and nothing in the middle: a clip on
// the page instead would be composited over a full-screen WebGL canvas again
// every frame. waldorf.css sets the size of the cut.
const EDGES = ['top', 'right', 'bottom', 'left'] as const

export function Surround() {
  return EDGES.map((edge) => <div key={edge} className={`surround surround-${edge}`} aria-hidden />)
}
