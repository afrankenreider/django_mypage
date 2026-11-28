/**
 * A small isometric drawing kit. Parts are described in world units (x and
 * y on the floor, z up), projected to the screen, and painted back to
 * front as filled solids so nearer parts hide the ones behind them.
 *
 * The approach follows the Anatomy agent skill (wheresryan22/anatomy):
 * build a real object out of many small solids, shade each face by the way
 * it points, and keep every line on a surface.
 */

export type Tone = 'lo' | 'mid' | 'hi'

/** Style class for a mark drawn on a face. */
export type MarkKind = 'line' | 'faint' | 'dot' | 'glass' | 'lit' | 'lit-line'

export interface Mark {
  kind: MarkKind
  d: string
}

interface Bounds {
  x: number
  y: number
  z: number
  w: number
  d: number
  h: number
}

export interface Part extends Bounds {
  shape: 'box' | 'cylinder'
  tone: Tone
  /** Marks drawn on the part's faces, after the faces themselves. */
  marks: Mark[]
}

export type Point = [number, number]

/**
 * One assembly of an exploded figure: a set of parts that lifts together
 * and carries one color for its lit marks and callout.
 */
export interface Assembly<Id extends string = string> {
  id: Id
  title: string
  /** CSS color for the assembly's lit parts and its callout. */
  color: string
  /** How far the assembly rises when the figure is taken apart. */
  lift: number
  parts: Part[]
}

const COS = Math.cos(Math.PI / 6)
const SIN = 0.5
/** A circle on the floor projects to an ellipse with these radii. */
const ELLIPSE_X = Math.SQRT2 * COS
const ELLIPSE_Y = Math.SQRT2 * SIN

const round = (value: number) => Math.round(value * 100) / 100

/** [0, 1, ..., count - 1], for laying out repeated parts and marks. */
export const range = (count: number) => Array.from({ length: count }, (_, index) => index)

/** World point to screen point. Larger x + y is nearer the viewer. */
export const project = (x: number, y: number, z: number): Point => [
  round((x - y) * COS),
  round((x + y) * SIN - z),
]

const polygon = (points: Point[]) =>
  `M${points.map(([px, py]) => `${px} ${py}`).join('L')}Z`

const polyline = (points: Point[]) => `M${points.map(([px, py]) => `${px} ${py}`).join('L')}`

const ellipse = (cx: number, cy: number, z: number, r: number) => {
  const [sx, sy] = project(cx, cy, z)
  const rx = round(r * ELLIPSE_X)
  const ry = round(r * ELLIPSE_Y)
  return `M${round(sx - rx)} ${sy}A${rx} ${ry} 0 1 0 ${round(sx + rx)} ${sy}A${rx} ${ry} 0 1 0 ${round(sx - rx)} ${sy}Z`
}

/** Marks on a horizontal plane at height z. */
export const onTop = (z: number) => ({
  line: (x1: number, y1: number, x2: number, y2: number, kind: MarkKind = 'line'): Mark => ({
    kind,
    d: polyline([project(x1, y1, z), project(x2, y2, z)]),
  }),
  path: (points: [number, number][], kind: MarkKind = 'line'): Mark => ({
    kind,
    d: polyline(points.map(([x, y]) => project(x, y, z))),
  }),
  rect: (x: number, y: number, w: number, d: number, kind: MarkKind = 'line'): Mark => ({
    kind,
    d: polygon([
      project(x, y, z),
      project(x + w, y, z),
      project(x + w, y + d, z),
      project(x, y + d, z),
    ]),
  }),
  circle: (cx: number, cy: number, r: number, kind: MarkKind = 'line'): Mark => ({
    kind,
    d: ellipse(cx, cy, z, r),
  }),
})

/** Marks on a vertical plane facing +x (the right-hand faces). */
export const onRight = (x: number) => ({
  line: (y1: number, z1: number, y2: number, z2: number, kind: MarkKind = 'line'): Mark => ({
    kind,
    d: polyline([project(x, y1, z1), project(x, y2, z2)]),
  }),
  rect: (y: number, z: number, d: number, h: number, kind: MarkKind = 'line'): Mark => ({
    kind,
    d: polygon([
      project(x, y, z),
      project(x, y + d, z),
      project(x, y + d, z + h),
      project(x, y, z + h),
    ]),
  }),
})

/** Marks on a vertical plane facing +y (the left-hand faces). */
export const onLeft = (y: number) => ({
  line: (x1: number, z1: number, x2: number, z2: number, kind: MarkKind = 'line'): Mark => ({
    kind,
    d: polyline([project(x1, y, z1), project(x2, y, z2)]),
  }),
  rect: (x: number, z: number, w: number, h: number, kind: MarkKind = 'line'): Mark => ({
    kind,
    d: polygon([
      project(x, y, z),
      project(x + w, y, z),
      project(x + w, y, z + h),
      project(x, y, z + h),
    ]),
  }),
})

export const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  tone: Tone,
  marks: Mark[] = [],
): Part => ({ shape: 'box', x, y, z, w, d, h, tone, marks })

/** An upright cylinder centered on (cx, cy). */
export const cylinder = (
  cx: number,
  cy: number,
  z: number,
  r: number,
  h: number,
  tone: Tone,
  marks: Mark[] = [],
): Part => ({ shape: 'cylinder', x: cx - r, y: cy - r, z, w: r * 2, d: r * 2, h, tone, marks })

export interface Faces {
  top: string
  left: string
  right: string
}

/** The three faces of a part that this camera can see. */
export function facesOf(part: Part): Faces {
  const { x, y, z, w, d, h } = part
  if (part.shape === 'cylinder') {
    const r = w / 2
    const [sx, top] = project(x + r, y + r, z + h)
    const [, bottom] = project(x + r, y + r, z)
    const rx = round(r * ELLIPSE_X)
    const ry = round(r * ELLIPSE_Y)
    // One wall under the cap, split down the middle into a lit and a shaded half.
    const half = (side: 1 | -1) =>
      `M${sx} ${top}L${sx} ${round(bottom + ry)}A${rx} ${ry} 0 0 ${side === 1 ? 0 : 1} ${round(sx + side * rx)} ${bottom}L${round(sx + side * rx)} ${top}Z`
    return { top: ellipse(x + r, y + r, z + h, r), left: half(-1), right: half(1) }
  }
  return {
    top: polygon([
      project(x, y, z + h),
      project(x + w, y, z + h),
      project(x + w, y + d, z + h),
      project(x, y + d, z + h),
    ]),
    left: polygon([
      project(x, y + d, z + h),
      project(x + w, y + d, z + h),
      project(x + w, y + d, z),
      project(x, y + d, z),
    ]),
    right: polygon([
      project(x + w, y, z + h),
      project(x + w, y + d, z + h),
      project(x + w, y + d, z),
      project(x + w, y, z),
    ]),
  }
}

/** True when `a` lies wholly behind or below `b` along some axis. */
const behind = (a: Bounds, b: Bounds) =>
  a.x + a.w <= b.x || a.y + a.d <= b.y || a.z + a.h <= b.z

/**
 * Painter's order: a part is drawn after everything it can hide. Two boxes
 * that are each "behind" the other on different axes never overlap on
 * screen, so they need no ordering between them.
 */
export function paintOrder(parts: Part[]): Part[] {
  const depth = (part: Part) => part.x + part.y + part.z
  const pending = [...parts].sort((a, b) => depth(a) - depth(b))
  const blockers = new Map<Part, Set<Part>>(pending.map((part) => [part, new Set<Part>()]))
  for (const a of pending) {
    for (const b of pending) {
      if (a !== b && behind(a, b) && !behind(b, a)) blockers.get(b)?.add(a)
    }
  }

  const ordered: Part[] = []
  while (pending.length > 0) {
    // Fall back to the farthest part if an ordering cycle ever appears.
    const index = Math.max(
      0,
      pending.findIndex((part) => blockers.get(part)?.size === 0),
    )
    const [next] = pending.splice(index, 1)
    ordered.push(next)
    for (const part of pending) blockers.get(part)?.delete(next)
  }
  return ordered
}

export interface ViewBox {
  x: number
  y: number
  width: number
  height: number
}

/** Screen bounds of a set of parts, each raised by its own lift, plus padding. */
export function boundsOf(groups: { parts: Part[]; lift: number }[], pad: number): ViewBox {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { parts, lift } of groups) {
    for (const { x, y, z, w, d, h } of parts) {
      for (const [px, py, pz] of [
        [x, y + d, z],
        [x + w, y, z],
        [x + w, y + d, z],
        [x, y, z + h + lift],
      ]) {
        const [sx, sy] = project(px, py, pz)
        minX = Math.min(minX, sx)
        maxX = Math.max(maxX, sx)
        minY = Math.min(minY, sy)
        maxY = Math.max(maxY, sy)
      }
    }
  }
  return {
    x: Math.floor(minX - pad),
    y: Math.floor(minY - pad),
    width: Math.ceil(maxX - minX + pad * 2),
    height: Math.ceil(maxY - minY + pad * 2),
  }
}
