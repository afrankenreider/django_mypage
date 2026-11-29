/** "$1.25M", "$840K", "$12K": compact dollars for chart labels and stats. */
export function money(value: number): string {
  const sign = value < 0 ? '-' : ''
  const amount = Math.abs(value)
  if (amount >= 1e6) return `${sign}$${(amount / 1e6).toFixed(amount >= 1e7 ? 1 : 2)}M`
  if (amount >= 1e3) return `${sign}$${Math.round(amount / 1e3)}K`
  return `${sign}$${Math.round(amount)}`
}

/** "1,000,000" */
export const count = (value: number) => Math.round(value).toLocaleString('en-US')

/** "24.0M", "960K" */
export function compactCount(value: number): string {
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`
  if (value >= 1e3) return `${Math.round(value / 1e3)}K`
  return String(Math.round(value))
}

/** "640 ms", "2.47 s" */
export const duration = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`)
