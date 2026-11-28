/** Small helpers shared by the boosting charts: scales, ticks, and paths. */

export interface Margin {
  top: number
  right: number
  bottom: number
  left: number
}

export const linear = (domain: [number, number], range: [number, number]) => {
  const [d0, d1] = domain
  const [r0, r1] = range
  const scale = (value: number) => r0 + ((value - d0) / (d1 - d0 || 1)) * (r1 - r0)
  scale.invert = (pixel: number) => d0 + ((pixel - r0) / (r1 - r0 || 1)) * (d1 - d0)
  return scale
}

/** Round tick values covering [min, max], about `count` of them. */
export function ticks(min: number, max: number, count: number): number[] {
  const span = max - min || 1
  const raw = span / Math.max(1, count)
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= raw) ?? raw
  const start = Math.ceil(min / step - 1e-9) * step
  const values: number[] = []
  for (let value = start; value <= max + 1e-9; value += step) values.push(Math.round(value / step) * step)
  return values
}

export const formatTick = (value: number) => {
  const rounded = Math.round(value * 100) / 100
  return Object.is(rounded, -0) ? '0' : String(rounded)
}

/** A line through points, as an SVG path. */
export const linePath = (points: [number, number][]) =>
  points.length === 0 ? '' : `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`

/** A step function: holds each value until the next x, like a tree's prediction. */
export const stepPath = (points: [number, number][]) => {
  if (points.length === 0) return ''
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`
  for (let index = 1; index < points.length; index += 1) {
    d += `H${points[index][0].toFixed(1)}V${points[index][1].toFixed(1)}`
  }
  return d
}

export const padDomain = (values: number[], pad = 0.08): [number, number] => {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const extra = (max - min || 1) * pad
  return [min - extra, max + extra]
}
