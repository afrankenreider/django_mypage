/**
 * Gradient boosting for one input and squared error, small enough to read.
 *
 *   F0(x) = mean(y)
 *   for m = 1..M:
 *     r_i   = y_i - F_{m-1}(x_i)      residuals: the negative gradient of (y - F)^2 / 2
 *     h_m   = a regression tree fit to (x_i, r_i)
 *     F_m   = F_{m-1} + rate * h_m
 *
 * Trees are grown greedily: each split is the threshold that most reduces
 * the squared error of the residuals, and each leaf predicts the mean
 * residual of its points, which is the best constant for squared error.
 * Everything is deterministic given the data and settings.
 */

export interface Point {
  x: number
  y: number
}

export interface Split {
  kind: 'split'
  threshold: number
  /** Points in the node, for the tree drawing. */
  count: number
  left: TreeNode
  right: TreeNode
}

export interface Leaf {
  kind: 'leaf'
  value: number
  count: number
}

export type TreeNode = Split | Leaf

export interface BoostSettings {
  trees: number
  rate: number
  depth: number
  /** Fewest training points a leaf may hold. */
  minLeaf: number
}

export interface BoostResult {
  base: number
  trees: TreeNode[]
  /** Training residuals each tree was fit to: residuals[m - 1] belongs to tree m. */
  residuals: number[][]
  /** Mean squared error after m trees, m = 0..M. */
  trainLoss: number[]
  testLoss: number[]
}

/** Seeded uniform numbers in [0, 1), so samples repeat exactly (mulberry32). */
export function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Standard normal draws from a uniform source (Box-Muller). */
export function normal(random: () => number): () => number {
  return () => {
    const u = Math.max(random(), Number.EPSILON)
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random())
  }
}

export function predictTree(node: TreeNode, x: number): number {
  let current = node
  while (current.kind === 'split') current = x < current.threshold ? current.left : current.right
  return current.value
}

/**
 * Grow a regression tree on points already sorted by x. `order` holds the
 * indices of this node's points in ascending x.
 */
function grow(xs: number[], targets: number[], order: number[], depth: number, minLeaf: number): TreeNode {
  const n = order.length
  let total = 0
  for (const i of order) total += targets[i]
  const leaf: Leaf = { kind: 'leaf', value: n > 0 ? total / n : 0, count: n }
  if (depth === 0 || n < minLeaf * 2) return leaf

  // Minimizing SSE over a split is the same as maximizing sumL^2/nL + sumR^2/nR.
  let best = (total * total) / n
  let bestAt = -1
  let left = 0
  for (let k = 0; k < n - 1; k += 1) {
    left += targets[order[k]]
    const nl = k + 1
    const nr = n - nl
    if (nl < minLeaf || nr < minLeaf) continue
    if (xs[order[k]] === xs[order[k + 1]]) continue
    const right = total - left
    const score = (left * left) / nl + (right * right) / nr
    if (score > best + 1e-12) {
      best = score
      bestAt = k
    }
  }
  if (bestAt < 0) return leaf

  const threshold = (xs[order[bestAt]] + xs[order[bestAt + 1]]) / 2
  return {
    kind: 'split',
    threshold,
    count: n,
    left: grow(xs, targets, order.slice(0, bestAt + 1), depth - 1, minLeaf),
    right: grow(xs, targets, order.slice(bestAt + 1), depth - 1, minLeaf),
  }
}

export function fitTree(points: Point[], targets: number[], depth: number, minLeaf: number): TreeNode {
  const xs = points.map((point) => point.x)
  const order = xs.map((_, index) => index).sort((a, b) => xs[a] - xs[b])
  return grow(xs, targets, order, depth, minLeaf)
}

const mse = (actual: number[], predicted: number[]) =>
  actual.reduce((sum, value, index) => sum + (value - predicted[index]) ** 2, 0) / Math.max(1, actual.length)

export function boost(train: Point[], test: Point[], settings: BoostSettings): BoostResult {
  const base = train.reduce((sum, point) => sum + point.y, 0) / Math.max(1, train.length)
  const trainFit = train.map(() => base)
  const testFit = test.map(() => base)
  const trees: TreeNode[] = []
  const residuals: number[][] = []
  const trainLoss = [mse(train.map((point) => point.y), trainFit)]
  const testLoss = [mse(test.map((point) => point.y), testFit)]

  for (let m = 1; m <= settings.trees; m += 1) {
    const residual = train.map((point, index) => point.y - trainFit[index])
    const tree = fitTree(train, residual, settings.depth, settings.minLeaf)
    train.forEach((point, index) => {
      trainFit[index] += settings.rate * predictTree(tree, point.x)
    })
    test.forEach((point, index) => {
      testFit[index] += settings.rate * predictTree(tree, point.x)
    })
    trees.push(tree)
    residuals.push(residual)
    trainLoss.push(mse(train.map((point) => point.y), trainFit))
    testLoss.push(mse(test.map((point) => point.y), testFit))
  }

  return { base, trees, residuals, trainLoss, testLoss }
}

/** The ensemble after `m` trees, evaluated at each x. */
export function predictEnsemble(result: BoostResult, m: number, rate: number, xs: number[]): number[] {
  return xs.map((x) => {
    let value = result.base
    for (let index = 0; index < m; index += 1) value += rate * predictTree(result.trees[index], x)
    return value
  })
}

export function leavesOf(node: TreeNode): number {
  return node.kind === 'leaf' ? 1 : leavesOf(node.left) + leavesOf(node.right)
}

/** The m (0..M) with the lowest test error: where early stopping would stop. */
export function bestStop(result: BoostResult): number {
  return result.testLoss.reduce((best, value, index, all) => (value < all[best] - 1e-12 ? index : best), 0)
}
