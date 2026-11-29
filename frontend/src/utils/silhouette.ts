/**
 * Mean silhouette coefficient, as scikit-learn computes it with Euclidean
 * distance. For each point, a is the mean distance to the rest of its own
 * cluster and b the smallest mean distance to another cluster; its score is
 * (b - a) / max(a, b), or 0 when it is alone in its cluster. Like
 * scikit-learn, it is only defined for 2 to n - 1 clusters; otherwise this
 * returns null.
 */
export function silhouetteScore(points: { x: number; y: number }[], assignments: number[]): number | null {
  const clusters = new Set(assignments).size
  if (clusters < 2 || clusters >= points.length) return null

  const scores = points.map((point, i) => {
    const own = assignments[i]
    const sums = new Map<number, { total: number; count: number }>()
    points.forEach((other, j) => {
      if (i === j) return
      const entry = sums.get(assignments[j]) ?? { total: 0, count: 0 }
      entry.total += Math.hypot(point.x - other.x, point.y - other.y)
      entry.count += 1
      sums.set(assignments[j], entry)
    })

    const mine = sums.get(own)
    if (!mine) return 0
    const a = mine.total / mine.count
    let b = Infinity
    sums.forEach((entry, cluster) => {
      if (cluster !== own) b = Math.min(b, entry.total / entry.count)
    })
    const scale = Math.max(a, b)
    return scale === 0 ? 0 : (b - a) / scale
  })

  return scores.reduce((sum, value) => sum + value, 0) / scores.length
}
