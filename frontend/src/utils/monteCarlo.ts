/**
 * Portfolio Monte Carlo, in TypeScript, plus the loader for the Rust build
 * of the same engine (frontend/rust/montecarlo, compiled to WebAssembly).
 *
 * simulateTs is a line-for-line copy of `simulate` in lib.rs: the same
 * xoshiro128** generator, the same polar normal transform, and the same
 * order of floating-point operations, so a seed gives the same paths in
 * both engines up to the last bits of exp, ln, and sqrt.
 */

export interface Asset {
  name: string
  /** Expected annual return, as a fraction (0.07 is 7%). */
  mu: number
  /** Annual volatility, as a fraction. */
  sigma: number
  /** Portfolio weight, as a fraction. */
  weight: number
}

export interface EngineParams {
  steps: number
  every: number
  drift: Float64Array
  vol: Float64Array
  weights: Float64Array
  chol: Float64Array
  bins: number
  lo: number
  hi: number
}

export interface EngineResult {
  /** Final wealth per path, starting from 1. */
  terminal: Float64Array
  /** rows x bins counts of ln(wealth) at each checkpoint. */
  counts: Uint32Array
}

export const MAX_ASSETS = 8
export const BINS = 2048

/**
 * Lower-triangular Cholesky factor of a correlation matrix, row-major, or
 * null when the matrix is not positive definite.
 */
export function cholesky(corr: number[][]): Float64Array | null {
  const k = corr.length
  const l = new Float64Array(k * k)
  for (let i = 0; i < k; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = corr[i][j]
      for (let m = 0; m < j; m += 1) sum -= l[i * k + m] * l[j * k + m]
      if (i === j) {
        if (sum <= 1e-12) return null
        l[i * k + i] = Math.sqrt(sum)
      } else {
        l[i * k + j] = sum / l[j * k + j]
      }
    }
  }
  return l
}

/** Per-step terms and histogram range for a portfolio and horizon. */
export function prepare(assets: Asset[], chol: Float64Array, years: number, stepsPerYear: number): EngineParams {
  const dt = 1 / stepsPerYear
  const steps = Math.round(years * stepsPerYear)
  const sigmaMax = Math.max(...assets.map((asset) => asset.sigma), 1e-6)
  const muMin = Math.min(...assets.map((asset) => asset.mu - (asset.sigma * asset.sigma) / 2), 0)
  const muMax = Math.max(...assets.map((asset) => asset.mu), 0)
  const spread = 6 * sigmaMax * Math.sqrt(years)
  return {
    steps,
    every: stepsPerYear / 12,
    drift: Float64Array.from(assets, (asset) => (asset.mu - (asset.sigma * asset.sigma) / 2) * dt),
    vol: Float64Array.from(assets, (asset) => asset.sigma * Math.sqrt(dt)),
    weights: Float64Array.from(assets, (asset) => asset.weight),
    chol,
    bins: BINS,
    lo: muMin * years - spread,
    hi: muMax * years + spread,
  }
}

/** SplitMix32 then xoshiro128**, as in lib.rs. */
class Rng {
  private s0: number
  private s1: number
  private s2: number
  private s3: number

  constructor(seed: number) {
    let state = seed >>> 0
    const next = () => {
      state = (state + 0x9e3779b9) >>> 0
      let z = state
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0
      return (z ^ (z >>> 16)) >>> 0
    }
    this.s0 = next()
    this.s1 = next()
    this.s2 = next()
    this.s3 = next()
  }

  nextU32(): number {
    const product = Math.imul(this.s1, 5)
    const rotated = (product << 7) | (product >>> 25)
    const result = Math.imul(rotated, 9) >>> 0
    const t = (this.s1 << 9) >>> 0
    this.s2 = (this.s2 ^ this.s0) >>> 0
    this.s3 = (this.s3 ^ this.s1) >>> 0
    this.s1 = (this.s1 ^ this.s2) >>> 0
    this.s0 = (this.s0 ^ this.s3) >>> 0
    this.s2 = (this.s2 ^ t) >>> 0
    this.s3 = ((this.s3 << 11) | (this.s3 >>> 21)) >>> 0
    return result
  }

  uniform(): number {
    const a = this.nextU32() >>> 5
    const b = this.nextU32() >>> 6
    return (a * 67108864 + b) / 9007199254740992
  }
}

export function simulateTs(params: EngineParams, paths: number, seed: number): EngineResult {
  const { steps, every, drift, vol, weights, chol, bins, lo, hi } = params
  const k = weights.length
  const scale = bins / (hi - lo)
  const terminal = new Float64Array(paths)
  const counts = new Uint32Array((steps / every) * bins)
  const z = new Float64Array(MAX_ASSETS)
  const rng = new Rng(seed)
  let spare = 0
  let hasSpare = false

  for (let path = 0; path < paths; path += 1) {
    let wealth = 1
    for (let step = 1; step <= steps; step += 1) {
      for (let i = 0; i < k; i += 1) {
        if (hasSpare) {
          hasSpare = false
          z[i] = spare
        } else {
          // Marsaglia's polar method, as in lib.rs.
          for (;;) {
            const u = 2 * rng.uniform() - 1
            const v = 2 * rng.uniform() - 1
            const s = u * u + v * v
            if (s > 0 && s < 1) {
              const factor = Math.sqrt((-2 * Math.log(s)) / s)
              spare = v * factor
              hasSpare = true
              z[i] = u * factor
              break
            }
          }
        }
      }
      let growth = 0
      for (let i = 0; i < k; i += 1) {
        let shock = 0
        for (let j = 0; j <= i; j += 1) shock += chol[i * k + j] * z[j]
        growth += weights[i] * Math.exp(drift[i] + vol[i] * shock)
      }
      wealth *= growth

      if (step % every === 0) {
        const row = step / every - 1
        const position = Math.floor((Math.log(wealth) - lo) * scale)
        const bin = position < 0 ? 0 : position >= bins ? bins - 1 : position
        counts[row * bins + bin] += 1
      }
    }
    terminal[path] = wealth
  }
  return { terminal, counts }
}

interface WasmExports {
  memory: WebAssembly.Memory
  mc_alloc_f64: (len: number) => number
  mc_alloc_u32: (len: number) => number
  mc_free_f64: (pointer: number, len: number) => void
  mc_free_u32: (pointer: number, len: number) => void
  mc_simulate: (
    assets: number,
    steps: number,
    every: number,
    bins: number,
    lo: number,
    hi: number,
    drift: number,
    vol: number,
    weights: number,
    chol: number,
    paths: number,
    seed: number,
    terminal: number,
    counts: number,
  ) => number
}

export type WasmEngine = (params: EngineParams, paths: number, seed: number) => EngineResult

/** Instantiate the Rust module from its bytes and wrap its exports. */
export async function loadWasm(bytes: ArrayBuffer): Promise<WasmEngine> {
  const { instance } = await WebAssembly.instantiate(bytes, {})
  const api = instance.exports as unknown as WasmExports

  return (params, paths, seed) => {
    const k = params.weights.length
    const rows = params.steps / params.every
    const inputs = [params.drift, params.vol, params.weights, params.chol]
    const pointers = inputs.map((values) => api.mc_alloc_f64(values.length))
    const terminalPointer = api.mc_alloc_f64(paths)
    const countsPointer = api.mc_alloc_u32(rows * params.bins)
    try {
      // Views are made after every allocation: growing memory detaches older ones.
      inputs.forEach((values, index) => new Float64Array(api.memory.buffer, pointers[index], values.length).set(values))
      const code = api.mc_simulate(
        k,
        params.steps,
        params.every,
        params.bins,
        params.lo,
        params.hi,
        pointers[0],
        pointers[1],
        pointers[2],
        pointers[3],
        paths,
        seed,
        terminalPointer,
        countsPointer,
      )
      if (code !== 0) throw new Error(`The Rust engine rejected the inputs (code ${code}).`)
      return {
        terminal: new Float64Array(api.memory.buffer, terminalPointer, paths).slice(),
        counts: new Uint32Array(api.memory.buffer, countsPointer, rows * params.bins).slice(),
      }
    } finally {
      inputs.forEach((values, index) => api.mc_free_f64(pointers[index], values.length))
      api.mc_free_f64(terminalPointer, paths)
      api.mc_free_u32(countsPointer, rows * params.bins)
    }
  }
}

export interface Band {
  /** Months from the start: checkpoints are monthly. */
  month: number
  /** Wealth multiples at the 5th, 25th, 50th, 75th, and 95th percentiles. */
  values: [number, number, number, number, number]
}

export const BAND_QUANTILES = [0.05, 0.25, 0.5, 0.75, 0.95] as const

/** Percentile bands over time from the checkpoint histograms, interpolating inside a bin. */
export function bandsFrom(counts: Uint32Array, params: EngineParams, paths: number): Band[] {
  const rows = params.steps / params.every
  const width = (params.hi - params.lo) / params.bins
  const bands: Band[] = [{ month: 0, values: [1, 1, 1, 1, 1] }]
  for (let row = 0; row < rows; row += 1) {
    const offset = row * params.bins
    const values = BAND_QUANTILES.map((q) => {
      const target = q * paths
      let seen = 0
      for (let bin = 0; bin < params.bins; bin += 1) {
        const count = counts[offset + bin]
        if (seen + count >= target && count > 0) {
          const within = (target - seen) / count
          return Math.exp(params.lo + (bin + within) * width)
        }
        seen += count
      }
      return Math.exp(params.hi)
    }) as Band['values']
    bands.push({ month: row + 1, values })
  }
  return bands
}

export interface Summary {
  mean: number
  median: number
  p5: number
  p1: number
  /** Loss from the start at the 5th percentile; 0 if the 5th percentile is a gain. */
  var95: number
  /** Average loss from the start across the worst 5% of paths. */
  cvar95: number
  probabilityOfLoss: number
  /** Sorted final wealth multiples, for the histogram. */
  sorted: Float64Array
}

export function summarize(terminal: Float64Array): Summary {
  const sorted = terminal.slice().sort()
  const n = sorted.length
  const at = (q: number) => {
    const position = q * (n - 1)
    const low = Math.floor(position)
    const high = Math.min(n - 1, low + 1)
    return sorted[low] + (sorted[high] - sorted[low]) * (position - low)
  }
  let total = 0
  let losses = 0
  for (let i = 0; i < n; i += 1) {
    total += sorted[i]
    if (sorted[i] < 1) losses += 1
  }
  const tail = Math.max(1, Math.floor(n * 0.05))
  let tailTotal = 0
  for (let i = 0; i < tail; i += 1) tailTotal += sorted[i]
  return {
    mean: total / n,
    median: at(0.5),
    p5: at(0.05),
    p1: at(0.01),
    var95: Math.max(0, 1 - at(0.05)),
    cvar95: Math.max(0, 1 - tailTotal / tail),
    probabilityOfLoss: losses / n,
    sorted,
  }
}
