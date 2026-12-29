import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The look: a glockenspiel one can run on (ART.md, "The look"). One material
// for everything. Colours sit in the vertices, and so does how a thing
// shines: felt not at all, enamel with a small sharp window, metal in bands.
// Nothing here is made when the module loads.

export const RAINBOW = ['#e63a34', '#f58220', '#fbc81f', '#52b848', '#1fa6b8', '#2f6fd6', '#7a4bc0', '#e2559a'] as const
export const C = {
  steel: '#dfe6ea', brass: '#f3b43a', brassDark: '#c07f1e', wood: '#e9c98f', woodDark: '#c99d5c', felt: '#3f8f5b', feltDark: '#2f7450', feltPale: '#79b97a', cream: '#fff6e2', white: '#ffffff', black: '#2a2330', cheek: '#ff8f8f', mouth: '#8f2338', tongue: '#ff7d8c',
  mud: '#7a4a24', mudDark: '#5a3318', water: '#8fdcf5', foam: '#f4fdff', sauce: '#e2321f', custard: '#fff1c9', whip: '#fffdf4', goo: '#7ed321', gooDark: '#4fa310', night: '#2b3a8c', nightPale: '#4d62c9', bin: '#3d5a52', pink: '#ff8fb8', wafer: '#dfa050', mustard: '#ffc52b', noodle: '#ffe9a6', gown: '#ff9fc6', gownPale: '#ffe1ee', gold: '#ffcc3d', sack: '#b9935a', sackDark: '#8f6c3b', patch: '#6d86a8', string: '#f1e3bd', bird: '#3ea7e0', beak: '#ff9a2e', twig: '#8a5a30', pearl: '#fffaf0', ruby: '#ff3f6d', mint: '#4fd0b4', go: '#38b75a', goDark: '#1f8a44', stop: '#e0342c', stopDark: '#a81f1f',
} as const
export const SKY_TOP = '#5ab7ea', SKY_LOW = '#ffeccb'

/** How a thing shines. */
export const FELT = 0, SATIN = 0.45, ENAMEL = 1, METAL = 2

/**
 * What a surface gives back by the way it faces: light in the colours, the shine in the alpha. The left half is
 * for paint and felt, the right half for bare metal, which takes the sky above and the meadow below in bands.
 */
function lightBall(): THREE.DataTexture {
  const n = 96, data = new Uint8Array(n * 2 * n * 4)
  const soft = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  for (let v = 0; v < n; v++) for (let u = 0; u < n * 2; u++) {
    const metal = u >= n, x = ((u % n) + 0.5) / n * 2 - 1, y = (v + 0.5) / n * 2 - 1, r = Math.min(0.999, Math.hypot(x, y)), z = Math.sqrt(1 - r * r)
    const key = Math.max(0, -0.42 * x + 0.72 * y + 0.55 * z), up = y * 0.5 + 0.5
    let shade = 0.5 + 0.34 * key + 0.2 * up - 0.1 * soft(0.75, 1, r) * (1 - up), warm = 0.02 + key * 0.03
    // A window up on the left, and a thin light round the lower right edge.
    const window = soft(0.16, 0.1, Math.abs(x + 0.36)) * soft(0.17, 0.1, Math.abs(y - 0.5)) * (1 - 0.75 * soft(0.03, 0.012, Math.abs(x + 0.36)))
    let shine = Math.max(window, 0.3 * soft(0.86, 0.97, r) * soft(-0.2, 0.7, x - y * 0.5))
    if (metal) {
      const band = 0.5 + 0.5 * Math.sin(y * 7.2 + x * 1.4)
      shade = 0.34 + 0.5 * soft(0.25, 0.75, band) + 0.24 * soft(0.1, 0.8, y); warm = 0
      shine = Math.max(shine, 0.7 * soft(0.12, 0.02, Math.abs(y - 0.18 + x * 0.1)))
    }
    const i = (v * n * 2 + u) * 4, put = (k: number, value: number): void => { data[i + k] = Math.round(255 * Math.min(1, Math.max(0, value))) }
    put(0, shade + warm); put(1, shade); put(2, shade - warm + (1 - key) * 0.05); put(3, shine)
  }
  const texture = new THREE.DataTexture(data, n * 2, n, THREE.RGBAFormat)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function gradient(stops: readonly (readonly [number, string])[]): THREE.DataTexture {
  const n = 128, data = new Uint8Array(n * 4), a = new THREE.Color(), b = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), at = Math.max(1, stops.findIndex(([s]) => s >= t)), [s0, c0] = stops[at - 1], [s1, c1] = stops[at]
    a.set(c0).lerp(b.set(c1), (t - s0) / (s1 - s0)).convertLinearToSRGB()
    data.set([a.r * 255, a.g * 255, a.b * 255, 255], i * 4)
  }
  const texture = new THREE.DataTexture(data, 1, n, THREE.RGBAFormat)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function drawn(size: number, paint: (g: CanvasRenderingContext2D) => void): THREE.Texture {
  // The scene can be built where there is nothing to paint on, to be counted.
  if (typeof document === 'undefined') return new THREE.Texture()
  const el = document.createElement('canvas')
  el.width = el.height = size
  paint(el.getContext('2d')!)
  const texture = new THREE.CanvasTexture(el)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
const softRound = (): THREE.Texture => drawn(128, (g) => {
  const fade = g.createRadialGradient(64, 64, 4, 64, 64, 63)
  fade.addColorStop(0, 'rgba(255,255,255,1)'); fade.addColorStop(0.55, 'rgba(255,255,255,.6)'); fade.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = fade
  g.fillRect(0, 0, 128, 128)
})
/** A felt glove pointing up, with a dark edge that shows on any ground. */
const glove = (): THREE.Texture => drawn(192, (g) => {
  g.lineJoin = 'round'; g.lineCap = 'round'
  const finger = (x0: number, y0: number, x1: number, y1: number, w: number): void => { for (const [s, c] of [[w + 14, '#3a3044'], [w, '#fffdf6']] as const) { g.strokeStyle = c; g.lineWidth = s; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() } }
  finger(52, 104, 38, 88, 24)
  for (const [x, y] of [[92, 92], [116, 98], [138, 108]]) finger(x, 130, x, y, 26)
  g.fillStyle = '#3a3044'; g.beginPath(); g.ellipse(100, 138, 56, 46, 0, 0, 7); g.fill()
  finger(68, 120, 68, 26, 27)
  g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(100, 138, 49, 39, 0, 0, 7); g.fill()
  g.fillStyle = '#f0709a'; g.beginPath(); g.roundRect(62, 158, 78, 20, 9); g.fill()
})

export type Look = ReturnType<typeof makeLook>
export function makeLook() {
  const matcap = lightBall(), sky = gradient([[0, '#cfe9b8'], [0.42, SKY_LOW], [0.62, '#bfe6f2'], [1, SKY_TOP]]), round = softRound(), hand = glove()
  const enamel = new THREE.MeshMatcapMaterial({ matcap, vertexColors: true })
  enamel.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('varying vec3 vViewPosition;', 'attribute float shine;\nvarying float vShine;\nvarying vec3 vViewPosition;').replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvShine = shine;')
    shader.fragmentShader = shader.fragmentShader
      .replace('varying vec3 vViewPosition;', 'varying float vShine;\nvarying vec3 vViewPosition;')
      .replace('texture2D( matcap, uv )', 'texture2D( matcap, vec2( clamp( uv.x, 0.012, 0.988 ) * 0.5 + ( vShine > 1.5 ? 0.5 : 0.0 ), uv.y ) )')
      .replace('diffuseColor.rgb * matcapColor.rgb;', 'diffuseColor.rgb * matcapColor.rgb * 1.16 + matcapColor.a * min( vShine, 1.0 ) * 0.8;')
  }
  return {
    enamel, sky, round, hand,
    dispose(): void { for (const one of [matcap, sky, round, hand, enamel]) one.dispose() },
  }
}

// --- shapes -------------------------------------------------------------------

export type Shape = THREE.BufferGeometry
type At = readonly [x: number, y: number, z: number]

/** One colour and one shine all over, or a colour for each place. */
export function paint(shape: Shape, colour: string | ((x: number, y: number, z: number) => string), shine: number = ENAMEL): Shape {
  const g = shape.index ? shape.toNonIndexed() : shape, p = g.attributes.position, n = p.count, data = new Float32Array(n * 3), c = new THREE.Color()
  if (shape !== g) shape.dispose()
  // A colour is chosen for a whole triangle, so an edge between two colours is clean.
  for (let i = 0; i < n; i += 3) {
    c.set(typeof colour === 'string' ? colour : colour((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3))
    for (let k = 0; k < 3; k++) data.set([c.r, c.g, c.b], (i + k) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3))
  g.setAttribute('shine', new THREE.BufferAttribute(new Float32Array(n).fill(shine), 1))
  g.deleteAttribute('uv')
  return g
}
export function join(parts: Shape[]): Shape {
  const g = mergeGeometries(parts)!
  for (const part of parts) part.dispose()
  return g
}
export const ball = (r: number, [x, y, z]: At = [0, 0, 0], [sx, sy, sz]: At = [1, 1, 1], detail = 14): Shape => new THREE.SphereGeometry(r, detail, Math.max(5, Math.round(detail * 0.7))).scale(sx, sy, sz).translate(x, y, z)
export const turned = (profile: readonly (readonly [number, number])[], segments = 22): Shape => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segments)
export const ring = (r: number, tube: number, around = 24, sides = 8, arc = Math.PI * 2): Shape => new THREE.TorusGeometry(r, tube, sides, around, arc)
export const cone = (r0: number, r1: number, h: number, segments = 14): Shape => new THREE.CylinderGeometry(r0, r1, h, segments)
export function rod(from: At, to: At, r: number, r2 = r, sides = 8): Shape {
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), sides)
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(a.x + d.x / 2, a.y + d.y / 2, a.z + d.z / 2)
}
/** A soft pipe through some places. */
export const pipe = (through: readonly At[], r: number, steps = 20, sides = 7, closed = false): Shape => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(through.map((p) => new THREE.Vector3(...p)), closed), steps, r, sides, closed)
/** A five-pointed star that faces +z, with its middle at 0. */
export function star(r: number, thick: number): Shape {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, far = i % 2 ? r * 0.48 : r; if (i === 0) s.moveTo(0, far); else s.lineTo(Math.sin(a) * far, Math.cos(a) * far) }
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -thick / 2)
}
/** A slab with its edges taken off, low in triangles. */
export function slab(w: number, h: number, d: number, bevel: number): Shape {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = d / 2 - bevel, r = bevel
  s.moveTo(-x, -y - r); s.lineTo(x, -y - r); s.lineTo(x + r, -y); s.lineTo(x + r, y); s.lineTo(x, y + r); s.lineTo(-x, y + r); s.lineTo(-x - r, y); s.lineTo(-x - r, -y); s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: h - bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0, bevelOffset: -bevel * 0.6, bevelSegments: 1, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0)
}

/** The bell everybody is built on: a wide rim below and a round shoulder above, one unit high. */
export const BELL: readonly (readonly [number, number])[] = [[0.44, 0.02], [0.55, 0], [0.57, 0.05], [0.5, 0.14], [0.43, 0.3], [0.38, 0.5], [0.355, 0.7], [0.33, 0.84], [0.25, 0.95], [0.12, 1], [0, 1]]
export function bellAt(h: number): number {
  for (let i = 2; i < BELL.length; i++) if (h <= BELL[i][1]) { const [r0, h0] = BELL[i - 1], [r1, h1] = BELL[i]; return h1 === h0 ? r1 : r0 + ((r1 - r0) * (h - h0)) / (h1 - h0) }
  return 0
}
