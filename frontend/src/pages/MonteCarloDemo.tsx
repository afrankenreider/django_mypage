import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import CasinoIcon from '@mui/icons-material/Casino'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import SpeedIcon from '@mui/icons-material/Speed'
import DemoHeader from '../components/DemoHeader'
import DemoTabs from '../components/DemoTabs'
import Segmented from '../components/Segmented'
import EndingHistogram from '../components/montecarlo/EndingHistogram'
import FanChart from '../components/montecarlo/FanChart'
import { compactCount, count, duration, money } from '../components/montecarlo/format'
import { useMediaQuery } from '../hooks/useMediaQuery'
import {
  bandsFrom,
  cholesky,
  prepare,
  summarize,
  type Asset,
  type Band,
  type EngineParams,
  type Summary,
} from '../utils/monteCarlo'
import type { Engine, RunRequest, RunResponse } from '../workers/monteCarloWorker'

type SectionId = 'simulator' | 'how'

const sections: { id: SectionId; label: string; icon: typeof ShowChartIcon }[] = [
  { id: 'simulator', label: 'Simulator', icon: ShowChartIcon },
  { id: 'how', label: 'How it works', icon: MenuBookIcon },
]

const INITIAL = 1_000_000
/** Runs at or under this many random draws start on their own when inputs change. */
const AUTO_DRAWS = 40e6
/** The most random draws one run may take, to keep a tab from working for minutes. */
const MAX_DRAWS = 400e6

interface Portfolio {
  id: string
  title: string
  assets: Asset[]
  corr: number[][]
}

/** Illustrative long-run assumptions, not forecasts. */
const presets: Portfolio[] = [
  {
    id: '60-40',
    title: '60/40',
    assets: [
      { name: 'Stocks', mu: 0.07, sigma: 0.16, weight: 0.6 },
      { name: 'Bonds', mu: 0.04, sigma: 0.06, weight: 0.4 },
    ],
    corr: [
      [1, 0.1],
      [0.1, 1],
    ],
  },
  {
    id: 'stocks',
    title: 'All stocks',
    assets: [{ name: 'Stocks', mu: 0.07, sigma: 0.16, weight: 1 }],
    corr: [[1]],
  },
  {
    id: 'three',
    title: 'Three assets',
    assets: [
      { name: 'Stocks', mu: 0.07, sigma: 0.16, weight: 0.5 },
      { name: 'Bonds', mu: 0.04, sigma: 0.06, weight: 0.35 },
      { name: 'Gold', mu: 0.05, sigma: 0.15, weight: 0.15 },
    ],
    corr: [
      [1, 0.1, 0.05],
      [0.1, 1, 0.2],
      [0.05, 0.2, 1],
    ],
  },
]

const pathChoices = [10_000, 100_000, 1_000_000]
const stepChoices = [12, 252]
const engineName: Record<Engine, string> = { rust: 'Rust (WebAssembly)', ts: 'TypeScript' }

interface RunResult {
  engine: Engine
  ms: number
  paths: number
  steps: number
  assets: number
  bands: Band[]
  summary: Summary
}

interface Race {
  ts: number
  rust: number
  paths: number
  identical: number
  maxRelative: number
  countsMatch: boolean
}

/**
 * One worker for both engines. Cancelling a run means restarting the
 * worker, so that only happens while a run is in flight; otherwise the
 * worker and its compiled Rust module are reused.
 */
function useEngine() {
  const worker = useRef<Worker | null>(null)
  const pending = useRef(new Map<number, (response: RunResponse) => void>())
  const nextId = useRef(1)

  const start = useCallback(() => {
    worker.current?.terminate()
    pending.current.forEach((resolve, id) => resolve({ id, engine: 'ts', ok: false, error: 'cancelled' }))
    pending.current.clear()
    const created = new Worker(new URL('../workers/monteCarloWorker.ts', import.meta.url), { type: 'module' })
    created.onmessage = (event: MessageEvent<RunResponse>) => {
      const resolve = pending.current.get(event.data.id)
      pending.current.delete(event.data.id)
      resolve?.(event.data)
    }
    worker.current = created
  }, [])

  useEffect(() => {
    start()
    return () => worker.current?.terminate()
  }, [start])

  const run = useCallback(
    (engine: Engine, params: EngineParams, paths: number, seed: number) =>
      new Promise<RunResponse>((resolve) => {
        const id = nextId.current
        nextId.current += 1
        pending.current.set(id, resolve)
        const request: RunRequest = { id, engine, params, paths, seed }
        worker.current?.postMessage(request)
      }),
    [],
  )

  const cancel = useCallback(() => {
    if (pending.current.size > 0) start()
  }, [start])

  return { run, cancel }
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value} {note && <span className="text-muted">{note}</span>}
      </dd>
    </div>
  )
}

export default function MonteCarloDemo() {
  const [section, setSection] = useState<SectionId>('simulator')
  const [presetId, setPresetId] = useState(presets[0].id)
  const [assets, setAssets] = useState<Asset[]>(presets[0].assets)
  const [corr, setCorr] = useState<number[][]>(presets[0].corr)
  const [years, setYears] = useState(10)
  const [stepsPerYear, setStepsPerYear] = useState(12)
  const [paths, setPaths] = useState(100_000)
  const [seed, setSeed] = useState(1)
  const [engine, setEngine] = useState<Engine>('rust')
  const [result, setResult] = useState<RunResult | null>(null)
  const [race, setRace] = useState<Race | null>(null)
  const [running, setRunning] = useState<null | 'run' | 'race'>(null)
  const [stale, setStale] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const rates = useRef<Record<Engine, number | null>>({ rust: null, ts: null })
  const { run, cancel } = useEngine()
  const wide = useMediaQuery('(min-width: 40rem)')

  const weightTotal = assets.reduce((sum, asset) => sum + asset.weight, 0)
  const chol = useMemo(() => cholesky(corr), [corr])
  const steps = years * stepsPerYear
  const draws = paths * steps * assets.length

  const problem = (() => {
    if (Math.abs(weightTotal - 1) > 0.0005) return `Weights add up to ${(weightTotal * 100).toFixed(1)}%. They need to add up to 100%.`
    if (assets.some((asset) => asset.weight < 0)) return 'Weights cannot be negative.'
    if (assets.some((asset) => asset.sigma < 0 || asset.sigma > 1)) return 'Volatility has to be between 0% and 100%.'
    if (assets.some((asset) => Math.abs(asset.mu) > 0.5)) return 'Expected returns have to be between -50% and 50%.'
    if (!chol) return 'These correlations cannot all hold at once (the matrix is not positive definite). Bring them closer to zero.'
    if (draws > MAX_DRAWS) return `That is ${compactCount(draws)} random draws; the limit here is ${compactCount(MAX_DRAWS)}. Lower the paths, the horizon, or the step size.`
    return null
  })()

  const params = useMemo(() => (chol ? prepare(assets, chol, years, stepsPerYear) : null), [assets, chol, years, stepsPerYear])

  // A ticking clock while a run is in flight.
  useEffect(() => {
    if (!running) return
    const begun = performance.now()
    setElapsed(0)
    const timer = window.setInterval(() => setElapsed(performance.now() - begun), 100)
    return () => window.clearInterval(timer)
  }, [running])

  const finish = useCallback(
    (response: Extract<RunResponse, { ok: true }>, runParams: EngineParams): RunResult => {
      rates.current[response.engine] = (runParams.steps * runParams.weights.length * response.terminal.length) / response.ms
      return {
        engine: response.engine,
        ms: response.ms,
        paths: response.terminal.length,
        steps: runParams.steps,
        assets: runParams.weights.length,
        bands: bandsFrom(response.counts, runParams, response.terminal.length),
        summary: summarize(response.terminal),
      }
    },
    [],
  )

  const runOnce = useCallback(
    async (which: Engine) => {
      if (!params || problem) return
      cancel()
      setRunning('run')
      setError(null)
      const response = await run(which, params, paths, seed)
      if (!response.ok) {
        if (response.error !== 'cancelled') setError(response.error)
        setRunning(null)
        return
      }
      setResult(finish(response, params))
      setStale(false)
      setRunning(null)
    },
    [params, problem, cancel, run, paths, seed, finish],
  )

  const runRace = async () => {
    if (!params || problem) return
    cancel()
    setRunning('race')
    setError(null)
    setRace(null)
    const ts = await run('ts', params, paths, seed)
    if (!ts.ok) {
      if (ts.error !== 'cancelled') setError(ts.error)
      setRunning(null)
      return
    }
    const rust = await run('rust', params, paths, seed)
    if (!rust.ok) {
      if (rust.error !== 'cancelled') setError(rust.error)
      setRunning(null)
      return
    }
    let identical = 0
    let maxRelative = 0
    for (let i = 0; i < ts.terminal.length; i += 1) {
      if (ts.terminal[i] === rust.terminal[i]) identical += 1
      else maxRelative = Math.max(maxRelative, Math.abs(ts.terminal[i] / rust.terminal[i] - 1))
    }
    const countsMatch = ts.counts.length === rust.counts.length && ts.counts.every((value, index) => value === rust.counts[index])
    rates.current.ts = (params.steps * params.weights.length * paths) / ts.ms
    setRace({ ts: ts.ms, rust: rust.ms, paths, identical, maxRelative, countsMatch })
    setResult(finish(rust, params))
    setStale(false)
    setRunning(null)
  }

  // Small runs follow the inputs; big ones wait for the Run button.
  useEffect(() => {
    if (problem || !params) return
    if (draws > AUTO_DRAWS) {
      setStale(true)
      return
    }
    const timer = window.setTimeout(() => runOnce(engine), 250)
    return () => window.clearTimeout(timer)
  }, [params, paths, seed, engine, problem])

  const loadPreset = (preset: Portfolio) => {
    setPresetId(preset.id)
    setAssets(preset.assets)
    setCorr(preset.corr)
  }

  const setAsset = (index: number, change: Partial<Asset>) => {
    setPresetId('')
    setAssets((current) => current.map((asset, i) => (i === index ? { ...asset, ...change } : asset)))
  }

  const setCorrelation = (i: number, j: number, value: number) => {
    setPresetId('')
    setCorr((current) => current.map((row, r) => row.map((cell, c) => ((r === i && c === j) || (r === j && c === i) ? value : cell))))
  }

  const estimate = (which: Engine) => {
    const rate = rates.current[which]
    return rate ? duration(draws / rate) : null
  }

  const pairs: [number, number][] = []
  for (let i = 0; i < assets.length; i += 1) for (let j = i + 1; j < assets.length; j += 1) pairs.push([i, j])

  const summary = result?.summary
  const chartHeight = wide ? 340 : 260

  return (
    <section className="apple-page pb-24 pt-14">
      <div className="apple-section">
        <DemoHeader
          kind="montecarlo"
          lede="Simulate a portfolio of correlated assets over up to 30 years and read off percentile bands, value at risk, and the chance of a loss. The same engine is written in Rust, compiled to WebAssembly, and in TypeScript, and you can race them."
        />

        <DemoTabs sections={sections} active={section} onChange={setSection} />

        {section === 'simulator' && (
          <div className="space-y-6">
            <div className="plate">
              <div className="plate-row border-b hairline dag-controls">
                <Segmented
                  label="Portfolio"
                  values={presets.map((preset) => preset.id)}
                  value={presetId}
                  name={(id) => presets.find((preset) => preset.id === id)?.title ?? id}
                  onChange={(id) => loadPreset(presets.find((preset) => preset.id === id) ?? presets[0])}
                />
                <span>Returns and volatilities are illustrative assumptions, not forecasts.</span>
              </div>

              <div className="overflow-x-auto px-4 py-3 sm:px-5">
                <table className="mc-assets">
                  <thead>
                    <tr>
                      <th scope="col">Asset</th>
                      <th scope="col">Expected return</th>
                      <th scope="col">Volatility</th>
                      <th scope="col">Weight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((asset, index) => (
                      <tr key={asset.name}>
                        <th scope="row">{asset.name}</th>
                        {(['mu', 'sigma', 'weight'] as const).map((field) => (
                          <td key={field}>
                            <span className="mc-input">
                              <input
                                type="number"
                                inputMode="decimal"
                                step={field === 'weight' ? 5 : 0.5}
                                value={Math.round(asset[field] * 1000) / 10}
                                aria-label={`${asset.name} ${field === 'mu' ? 'expected return' : field === 'sigma' ? 'volatility' : 'weight'}, percent`}
                                onChange={(event) => setAsset(index, { [field]: Number(event.target.value) / 100 })}
                              />
                              %
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {pairs.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    <span className="annot">Correlation</span>
                    {pairs.map(([i, j]) => (
                      <label key={`${i}-${j}`} className="inline-flex items-center gap-2 text-body">
                        {assets[i].name} and {assets[j].name}
                        <span className="mc-input">
                          <input
                            type="number"
                            step={0.05}
                            min={-0.95}
                            max={0.95}
                            value={corr[i][j]}
                            onChange={(event) => setCorrelation(i, j, Number(event.target.value))}
                          />
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="plate-row border-t hairline dag-controls">
                <label className="flex min-w-[14rem] flex-1 items-center gap-3">
                  <span className="shrink-0">Horizon</span>
                  <input type="range" min={1} max={30} value={years} onChange={(event) => setYears(Number(event.target.value))} className="min-w-0 flex-1" />
                  <span className="w-12 text-right tabular-nums text-ink">{years} yr</span>
                </label>
                <Segmented label="Steps" values={stepChoices} value={stepsPerYear} name={(value) => (value === 12 ? 'Monthly' : 'Daily')} onChange={setStepsPerYear} />
                <Segmented label="Paths" values={pathChoices} value={paths} name={compactCount} onChange={setPaths} />
                <button type="button" className="fig-toggle inline-flex items-center gap-1.5" onClick={() => setSeed((value) => value + 1)}>
                  <CasinoIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                  Seed {seed}
                </button>
              </div>

              <div className="plate-row border-t hairline dag-controls">
                <Segmented label="Engine" values={['rust', 'ts'] as Engine[]} value={engine} name={(value) => engineName[value]} onChange={setEngine} />
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className="fig-toggle inline-flex items-center gap-1.5" onClick={() => runOnce(engine)} disabled={!!problem || !!running}>
                    <PlayArrowIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                    Run
                  </button>
                  <button type="button" className="fig-toggle inline-flex items-center gap-1.5" onClick={runRace} disabled={!!problem || !!running}>
                    <SpeedIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                    Race both engines
                  </button>
                  {running && (
                    <button type="button" className="fig-toggle" onClick={() => { cancel(); setRunning(null) }}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              <p className="plate-row border-t hairline" aria-live="polite">
                {problem ? (
                  <span className="text-negative">{problem}</span>
                ) : running ? (
                  <span>
                    {running === 'race' ? 'Racing TypeScript, then Rust' : `Running in ${engineName[engine]}`} / {compactCount(draws)} random draws / {duration(elapsed)}
                  </span>
                ) : (
                  <span>
                    {compactCount(paths)} paths x {count(steps)} steps x {assets.length} {assets.length === 1 ? 'asset' : 'assets'} = {compactCount(draws)} random draws
                    {stale && ' / Inputs changed: press Run'}
                    {estimate(engine) && ` / About ${estimate(engine)} in ${engineName[engine]}`}
                  </span>
                )}
              </p>
            </div>

            {error && <p className="text-negative">{error}</p>}

            {result && summary && (
              <div className={`space-y-6 ${stale || running ? 'opacity-60' : ''}`}>
                <dl className="boost-stats mc-stats plate">
                  <Stat label="Median ending value" value={money(INITIAL * summary.median)} />
                  <Stat label="Mean ending value" value={money(INITIAL * summary.mean)} />
                  <Stat label="5th percentile" value={money(INITIAL * summary.p5)} />
                  <Stat label="Value at risk, 95%" value={summary.var95 > 0 ? money(INITIAL * summary.var95) : 'No loss'} note={summary.var95 > 0 ? 'loss at the 5th percentile' : undefined} />
                  <Stat label="Conditional VaR, 95%" value={summary.cvar95 > 0 ? money(INITIAL * summary.cvar95) : 'No loss'} note={summary.cvar95 > 0 ? 'average loss, worst 5%' : undefined} />
                  <Stat label="Chance of a loss" value={`${(summary.probabilityOfLoss * 100).toFixed(1)}%`} note={`after ${years} yr`} />
                </dl>

                <figure className="plate">
                  <figcaption className="plate-row border-b hairline">
                    <span>
                      <strong>Portfolio value</strong> / {money(INITIAL)} at the start, rebalanced every {stepsPerYear === 12 ? 'month' : 'day'}. Log scale.
                    </span>
                  </figcaption>
                  <div className="px-2 pt-4 sm:px-4">
                    <FanChart bands={result.bands} initial={INITIAL} height={chartHeight} />
                  </div>
                  <div className="plate-row border-t hairline dag-legend">
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="mc-key" data-kind="outer" /> 5th to 95th percentile
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="mc-key" data-kind="inner" /> 25th to 75th
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="boost-key" data-kind="model" /> Median
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="mc-key" data-kind="start" /> Start
                    </span>
                  </div>
                </figure>

                <div className="grid gap-6 lg:grid-cols-12">
                  <figure className="plate lg:col-span-7">
                    <figcaption className="plate-row border-b hairline">
                      <span>
                        <strong>Ending values</strong> / {count(result.paths)} paths after {years} {years === 1 ? 'year' : 'years'}. Log scale.
                      </span>
                    </figcaption>
                    <div className="px-2 pt-4 sm:px-4">
                      <EndingHistogram sorted={summary.sorted} p5={summary.p5} initial={INITIAL} height={wide ? 240 : 200} />
                    </div>
                    <div className="plate-row border-t hairline dag-legend">
                      <span className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className="mc-key" data-kind="tail" /> Worst 5%
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className="mc-key" data-kind="bar" /> Other paths
                      </span>
                    </div>
                  </figure>

                  <section className="plate lg:col-span-5" aria-labelledby="speed-title">
                    <div className="plate-row border-b hairline">
                      <span id="speed-title">
                        <strong>Speed</strong> / Same inputs, same seed
                      </span>
                    </div>
                    <div className="space-y-4 p-4 sm:p-5">
                      <p className="body-copy">
                        {engineName[result.engine]} ran {compactCount(result.paths * result.steps * result.assets)} draws in{' '}
                        {duration(result.ms)}: {compactCount((result.paths * result.steps * result.assets) / (result.ms / 1000))} per second.
                      </p>
                      {race ? <RaceBars race={race} /> : <p className="apple-copy text-sm">Race both engines to compare them on these inputs.</p>}
                    </div>
                  </section>
                </div>
              </div>
            )}
          </div>
        )}

        {section === 'how' && <HowItWorks />}
      </div>
    </section>
  )
}

function RaceBars({ race }: { race: Race }) {
  const slowest = Math.max(race.ts, race.rust)
  const rows: { engine: Engine; ms: number }[] = [
    { engine: 'rust', ms: race.rust },
    { engine: 'ts', ms: race.ts },
  ]
  const faster = race.rust <= race.ts ? 'Rust' : 'TypeScript'
  const ratio = Math.max(race.ts, race.rust) / Math.min(race.ts, race.rust)
  return (
    <div>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.engine}>
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="text-ink">{engineName[row.engine]}</span>
              <span className="annot tabular-nums text-ink">{duration(row.ms)}</span>
            </div>
            <span aria-hidden="true" className="mc-race" data-engine={row.engine}>
              <span style={{ width: `${(row.ms / slowest) * 100}%` } as CSSProperties} />
            </span>
          </li>
        ))}
      </ul>
      <p className="body-copy mt-4">
        {faster} was {ratio.toFixed(1)}x faster. {count(race.identical)} of {count(race.paths)} paths ended bit-for-bit identical
        {race.identical < race.paths ? `; the rest differ by at most ${race.maxRelative.toExponential(1)} in relative terms` : ''}.{' '}
        {race.countsMatch ? 'Every percentile band matches exactly.' : 'Some checkpoint counts differ.'}
      </p>
    </div>
  )
}

function Ledger({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-16 gap-y-6 border-t hairline py-10 sm:py-12 lg:grid-cols-12">
      <h2 className="display-heading text-2xl lg:col-span-4">{title}</h2>
      <div className="body-copy max-w-[62ch] space-y-4 text-lg lg:col-span-8">{children}</div>
    </section>
  )
}

function HowItWorks() {
  return (
    <div>
      <Ledger title="The model">
        <p>
          Each asset follows geometric Brownian motion: every step, its log return is drawn from a normal distribution with mean (μ − σ²/2)·Δt and standard deviation σ·√Δt. The shocks for different assets are tied together through the Cholesky factor of the correlation matrix.
        </p>
        <p>
          The portfolio holds fixed weights and is rebalanced back to them every step, so each step it grows by the weighted sum of the assets&apos; growth. With monthly steps that is a monthly rebalance; with daily steps, daily.
        </p>
      </Ledger>
      <Ledger title="Random numbers">
        <p>
          Both engines use xoshiro128**, seeded through SplitMix32, and turn its output into normal draws with Marsaglia&apos;s polar method. The generator only needs 32-bit integer math, which TypeScript can do at full speed with Math.imul.
        </p>
        <p>
          The engines run the same operations in the same order, so the same seed gives the same paths. The only differences come from how each runtime computes exp, ln, and sqrt in the last bit. The race reports how many paths come out bit-for-bit identical.
        </p>
      </Ledger>
      <Ledger title="Rust in the browser">
        <p>
          The Rust engine is a small crate with no dependencies, compiled to a WebAssembly module of about 20 KB. It does not use wasm-bindgen: it exports an allocator and one simulate function, and the page passes inputs and reads results through the module&apos;s memory.
        </p>
        <p>
          The compiled module is committed to the repository, so deploys do not need Rust. CI rebuilds it with the pinned toolchain and fails if the bytes differ from the committed file.
        </p>
      </Ledger>
      <Ledger title="Keeping the page responsive">
        <p>
          Both engines run in a Web Worker, so a million-path run never freezes the page. To keep memory flat, paths are not stored: each one adds its value to a histogram at every monthly checkpoint, and the percentile bands come from those histograms. Only the final values are kept, for the statistics and the histogram of endings.
        </p>
        <p>The timings exclude loading the module, but include each engine&apos;s warm-up, so the first run in either engine is slower than later ones.</p>
      </Ledger>
      <Ledger title="Reading the results">
        <p>
          Value at risk at 95% is the loss from the starting value at the 5th percentile of ending values: in 19 runs out of 20 the portfolio does at least that well. Conditional VaR is the average loss across the worst 5%, so it says how bad the bad cases are.
        </p>
      </Ledger>
      <Ledger title="What it leaves out">
        <p>
          Returns here are normal in log terms, with constant volatility and correlation. Real markets have fatter tails, volatility that clusters, and correlations that rise in a crisis, so this model understates the worst cases. There are no fees, taxes, contributions, or withdrawals.
        </p>
      </Ledger>
    </div>
  )
}
