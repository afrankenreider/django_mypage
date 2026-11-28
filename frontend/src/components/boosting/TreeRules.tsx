import type { TreeNode } from '../../utils/gradientBoosting'

interface Rule {
  low: number | null
  high: number | null
  value: number
  count: number
}

/** A tree on one input is a set of intervals, each with a constant. */
function rulesOf(node: TreeNode, low: number | null = null, high: number | null = null): Rule[] {
  if (node.kind === 'leaf') return [{ low, high, value: node.value, count: node.count }]
  return [...rulesOf(node.left, low, node.threshold), ...rulesOf(node.right, node.threshold, high)]
}

const condition = ({ low, high }: Rule) => {
  if (low === null && high === null) return 'every x'
  if (low === null) return `x < ${high?.toFixed(2)}`
  if (high === null) return `x ≥ ${low.toFixed(2)}`
  return `${low.toFixed(2)} ≤ x < ${high.toFixed(2)}`
}

interface TreeRulesProps {
  tree: TreeNode
  rate: number
}

/**
 * The newest tree written out as rules: each interval, how many training
 * points fell in it, the tree's output there, and what that adds to the
 * ensemble after the learning rate. Bars run left for negative, right for
 * positive; the sign is also in the number.
 */
export default function TreeRules({ tree, rate }: TreeRulesProps) {
  const rules = rulesOf(tree)
  const largest = Math.max(...rules.map((rule) => Math.abs(rule.value)), 1e-9)

  return (
    <table className="boost-rules">
      <thead>
        <tr>
          <th scope="col">If</th>
          <th scope="col" className="text-right">
            n
          </th>
          <th scope="col">Leaf</th>
          <th scope="col" className="text-right">
            Adds
          </th>
        </tr>
      </thead>
      <tbody>
        {rules.map((rule, index) => (
          <tr key={index}>
            <td className="font-mono">{condition(rule)}</td>
            <td className="text-right tabular-nums">{rule.count}</td>
            <td>
              <span className="boost-bar" aria-hidden="true">
                <span
                  style={{
                    left: rule.value < 0 ? `${50 - (Math.abs(rule.value) / largest) * 50}%` : '50%',
                    width: `${(Math.abs(rule.value) / largest) * 50}%`,
                  }}
                />
              </span>
              <span className="visually-hidden">{rule.value.toFixed(3)}</span>
            </td>
            <td className="text-right font-mono tabular-nums">
              {(rate * rule.value >= 0 ? '+' : '') + (rate * rule.value).toFixed(3)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
