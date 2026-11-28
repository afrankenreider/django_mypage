import { normal, seeded, type BoostSettings, type Point } from '../utils/gradientBoosting'

/**
 * One-dimensional datasets for the gradient boosting demo. Training and
 * test points share the true function and noise level but come from
 * different seeds. x runs from 0 to 10; the chart shows to 12 so the
 * extrapolation past the data is visible.
 */

export const X_MIN = 0
export const X_DATA_MAX = 10
export const X_MAX = 12

export interface Dataset {
  id: string
  title: string
  /** The function the points are drawn around. */
  truth: (x: number) => number
  summary: string
}

export const datasets: Dataset[] = [
  {
    id: 'wave',
    title: 'Wave',
    truth: (x) => Math.sin(x * 1.1) + 0.15 * x,
    summary: 'A sine wave on a slight upward slope. Smooth, so the model has to build curves out of steps.',
  },
  {
    id: 'steps',
    title: 'Steps',
    truth: (x) => (x < 2.5 ? -1 : x < 5 ? 0.8 : x < 7.5 ? -0.2 : 1.4),
    summary: 'Flat levels with sharp jumps. A tree can split right at a jump, so this is the easy case.',
  },
  {
    id: 'ramp',
    title: 'Ramp',
    truth: (x) => 0.35 * x - 1.75,
    summary: 'A straight line. Trees can only draw staircases, and past the last training point the prediction goes flat.',
  },
]

export const noiseLevels = [
  { label: 'Low', sigma: 0.1 },
  { label: 'Medium', sigma: 0.3 },
  { label: 'High', sigma: 0.6 },
]

export const TRAIN_SIZE = 60
export const TEST_SIZE = 60

/** Draw a sample: x uniform on the data range, y = truth(x) + Gaussian noise. */
export function sample(dataset: Dataset, sigma: number, seed: number, size: number): Point[] {
  const random = seeded(seed)
  const gauss = normal(seeded(seed * 7919 + 13))
  return Array.from({ length: size }, () => {
    const x = X_MIN + random() * (X_DATA_MAX - X_MIN)
    return { x, y: dataset.truth(x) + sigma * gauss() }
  }).sort((a, b) => a.x - b.x)
}

export const rates = [0.05, 0.1, 0.3, 1]
export const depths = [1, 2, 3, 4]
export const MAX_TREES = 200
export const MIN_LEAF = 3

export const defaultSettings: BoostSettings = { trees: MAX_TREES, rate: 0.1, depth: 2, minLeaf: MIN_LEAF }
