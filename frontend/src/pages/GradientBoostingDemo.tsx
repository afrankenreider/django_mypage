import { useEffect, useMemo, useState, type ReactNode } from 'react'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import LightbulbIcon from '@mui/icons-material/Lightbulb'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import CasinoIcon from '@mui/icons-material/Casino'
import DemoHeader from '../components/DemoHeader'
import DemoTabs from '../components/DemoTabs'
import FitChart, { type StepSeries } from '../components/boosting/FitChart'
import ResidualChart from '../components/boosting/ResidualChart'
import LossChart from '../components/boosting/LossChart'
import TreeRules from '../components/boosting/TreeRules'
import { padDomain } from '../components/boosting/plot'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { scrollToTabs } from '../utils/motion'
import {
  MAX_TREES,
  MIN_LEAF,
  TEST_SIZE,
  TRAIN_SIZE,
  X_DATA_MAX,
  X_MAX,
  X_MIN,
  datasets,
  depths,
  noiseLevels,
  rates,
  sample,
} from '../data/boostingDatasets'
import { bestStop, boost, leavesOf, predictTree, type BoostResult, type Point } from '../utils/gradientBoosting'

type SectionId = 'visualizer' | 'how' | 'practice'

const sections: { id: SectionId; label: string; icon: typeof ShowChartIcon }[] = [
  { id: 'visualizer', label: 'Visualizer', icon: ShowChartIcon },
  { id: 'how', label: 'How it works', icon: MenuBookIcon },
  { id: 'practice', label: 'In practice', icon: LightbulbIcon },
]

const PLAY_MS = 60

interface Settings {
  dataset: string
  noise: number
  rate: number
  depth: number
  seed: number
}

const defaults: Settings = { dataset: 'wave', noise: 1, rate: 0.1, depth: 2, seed: 0 }

interface Model {
  train: Point[]
  test: Point[]
  result: BoostResult
  /** Each training x, ascending: one representative per piece of the step functions. */
  reps: number[]
  edges: number[]
  /** cumulative[m][k]: the ensemble after m trees on piece k. */
  cumulative: Float64Array[]
  best: number
}

/** Fit all trees once per setting; scrubbing the tree count only reads from this. */
function buildModel(settings: Settings): Model {
  const dataset = datasets.find((item) => item.id === settings.dataset) ?? datasets[0]
  const sigma = noiseLevels[settings.noise].sigma
  const train = sample(dataset, sigma, settings.seed * 2 + 1, TRAIN_SIZE)
  const test = sample(dataset, sigma, settings.seed * 2 + 2, TEST_SIZE)
  const result = boost(train, test, { trees: MAX_TREES, rate: settings.rate, depth: settings.depth, minLeaf: MIN_LEAF })

  // Every split threshold is a midpoint between neighboring training x's,
  // so those midpoints are the only places any step function can change.
  const reps = train.map((point) => point.x)
  const edges = [X_MIN, ...reps.slice(1).map((value, index) => (reps[index] + value) / 2)]
  const cumulative = [Float64Array.from(reps, () => result.base)]
  result.trees.forEach((tree, index) => {
    const previous = cumulative[index]
    cumulative.push(Float64Array.from(reps, (rep, k) => previous[k] + settings.rate * predictTree(tree, rep)))
  })
  return { train, test, result, reps, edges, cumulative, best: bestStop(result) }
}

function Segmented<T extends string | number>({
  label,
  values,
  value,
  onChange,
  name,
}: {
  label: string
  values: T[]
  value: T
  onChange: (value: T) => void
  name: (value: T) => string
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0">{label}</span>
      <div className="demo-tabs dag-segmented" role="group" aria-label={label}>
        {values.map((option) => (
          <button key={option} type="button" className="demo-tab" aria-pressed={value === option} onClick={() => onChange(option)}>
            {name(option)}
          </button>
        ))}
      </div>
    </div>
  )
}

function Key({ kind, children }: { kind: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="boost-key" data-kind={kind} />
      {children}
    </span>
  )
}

export default function GradientBoostingDemo() {
  const [section, setSection] = useState<SectionId>('visualizer')
  const [settings, setSettings] = useState<Settings>(defaults)
  const [trees, setTrees] = useState(20)
  const [playing, setPlaying] = useState(false)
  const wide = useMediaQuery('(min-width: 40rem)')

  const model = useMemo(() => buildModel(settings), [settings])
  const dataset = datasets.find((item) => item.id === settings.dataset) ?? datasets[0]
  const { train, test, result, reps, edges, cumulative, best } = model

  const yDomain = useMemo(() => {
    const curve = Array.from({ length: 61 }, (_, index) => dataset.truth(X_MIN + ((X_MAX - X_MIN) * index) / 60))
    return padDomain([...train.map((point) => point.y), ...test.map((point) => point.y), ...curve])
  }, [dataset, train, test])

  const residualLimit = useMemo(() => Math.max(...result.residuals[0].map(Math.abs)) * 1.08, [result])

  useEffect(() => {
    if (!playing) return
    if (trees >= MAX_TREES) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setTrees((value) => Math.min(MAX_TREES, value + 1)), PLAY_MS)
    return () => window.clearTimeout(timer)
  }, [playing, trees])

  const update = (change: Partial<Settings>) => {
    setPlaying(false)
    setSettings((current) => ({ ...current, ...change }))
  }

  const apply = (next: Settings, count: number) => {
    setPlaying(false)
    setSettings(next)
    setTrees(count)
    setSection('visualizer')
    scrollToTabs()
  }

  const fit: StepSeries = { edges, values: Array.from(cumulative[trees]) }
  const shownTree = Math.max(1, trees)
  const tree = result.trees[shownTree - 1]
  const treeSeries: StepSeries = { edges, values: reps.map((rep) => predictTree(tree, rep)) }
  const chartHeight = wide ? 320 : 240
  const smallHeight = wide ? 240 : 200

  return (
    <section className="apple-page pb-24 pt-14">
      <div className="apple-section">
        <DemoHeader
          kind="boosting"
          lede="The finance dashboard forecasts with XGBoost, LightGBM, and CatBoost. All three are gradient boosting. This shows the idea in one dimension: each new tree fits whatever the trees before it got wrong, and the model is their sum."
        />

        <DemoTabs sections={sections} active={section} onChange={setSection} />

        {section === 'visualizer' && (
          <div className="space-y-6">
            <div className="plate">
              <div className="plate-row border-b hairline dag-controls">
                <Segmented
                  label="Data"
                  values={datasets.map((item) => item.id)}
                  value={settings.dataset}
                  name={(id) => datasets.find((item) => item.id === id)?.title ?? id}
                  onChange={(id) => update({ dataset: id })}
                />
                <Segmented
                  label="Noise"
                  values={noiseLevels.map((_, index) => index)}
                  value={settings.noise}
                  name={(index) => noiseLevels[index].label}
                  onChange={(noise) => update({ noise })}
                />
                <button type="button" className="fig-toggle inline-flex items-center gap-1.5" onClick={() => update({ seed: settings.seed + 1 })}>
                  <CasinoIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                  New sample
                </button>
              </div>
              <div className="plate-row border-b hairline dag-controls">
                <Segmented label="Learning rate" values={rates} value={settings.rate} name={String} onChange={(rate) => update({ rate })} />
                <Segmented label="Tree depth" values={depths} value={settings.depth} name={String} onChange={(depth) => update({ depth })} />
              </div>
              <div className="plate-row border-b hairline dag-controls">
                <button
                  type="button"
                  className="fig-toggle inline-flex items-center gap-1.5"
                  onClick={() => {
                    if (!playing && trees >= MAX_TREES) setTrees(0)
                    setPlaying((value) => !value)
                  }}
                >
                  {playing ? <PauseIcon aria-hidden="true" sx={{ fontSize: 16 }} /> : <PlayArrowIcon aria-hidden="true" sx={{ fontSize: 16 }} />}
                  {playing ? 'Pause' : 'Add trees'}
                </button>
                <label className="order-last flex w-full min-w-0 items-center gap-3 sm:order-none sm:w-auto sm:flex-1">
                  <span className="shrink-0">Trees</span>
                  <input
                    type="range"
                    min={0}
                    max={MAX_TREES}
                    value={trees}
                    onChange={(event) => {
                      setPlaying(false)
                      setTrees(Number(event.target.value))
                    }}
                    className="min-w-0 flex-1"
                  />
                  <span className="w-8 text-right tabular-nums text-ink">{trees}</span>
                </label>
              </div>

              <dl className="boost-stats">
                <div>
                  <dt>Train error</dt>
                  <dd>{result.trainLoss[trees].toFixed(3)}</dd>
                </div>
                <div>
                  <dt>Test error</dt>
                  <dd>{result.testLoss[trees].toFixed(3)}</dd>
                </div>
                <div>
                  <dt>Lowest test error</dt>
                  <dd>
                    {result.testLoss[best].toFixed(3)} <span className="text-muted">at {best} trees</span>
                  </dd>
                </div>
                <div>
                  <dt>Noise floor</dt>
                  <dd>{(noiseLevels[settings.noise].sigma ** 2).toFixed(3)}</dd>
                </div>
              </dl>
            </div>

            <figure className="plate">
              <figcaption className="plate-row border-b hairline">
                <span>
                  <strong>The model after {trees} {trees === 1 ? 'tree' : 'trees'}</strong> / {dataset.summary}
                </span>
              </figcaption>
              <div className="px-2 pt-4 sm:px-4">
                <FitChart
                  train={train}
                  test={test}
                  truth={dataset.truth}
                  fit={fit}
                  xDomain={[X_MIN, X_MAX]}
                  dataMax={X_DATA_MAX}
                  yDomain={yDomain}
                  height={chartHeight}
                  label={`Scatter of ${TRAIN_SIZE} training and ${TEST_SIZE} test points with the true function and the model's step-shaped prediction after ${trees} trees.`}
                />
              </div>
              <div className="plate-row border-t hairline dag-legend">
                <Key kind="train">Training points</Key>
                <Key kind="test">Test points</Key>
                <Key kind="truth">True function</Key>
                <Key kind="model">Model</Key>
              </div>
            </figure>

            <div className="grid gap-6 lg:grid-cols-2">
              <figure className="plate">
                <figcaption className="plate-row border-b hairline">
                  <span>
                    <strong>Tree {shownTree}</strong> / Fit to what the first {shownTree - 1} {shownTree === 2 ? 'tree' : 'trees'}
                    {shownTree === 1 ? ' (just the mean)' : ''} left over
                  </span>
                </figcaption>
                <div className="px-2 pt-4 sm:px-4">
                  <ResidualChart
                    xs={train.map((point) => point.x)}
                    residuals={result.residuals[shownTree - 1]}
                    tree={treeSeries}
                    xDomain={[X_MIN, X_MAX]}
                    limit={residualLimit}
                    height={smallHeight}
                    label={`Residuals before tree ${shownTree} and the step function tree ${shownTree} fits to them.`}
                  />
                </div>
                <div className="plate-row border-t hairline dag-legend">
                  <Key kind="train">Residual: actual minus model</Key>
                  <Key kind="model">Tree {shownTree}</Key>
                </div>
              </figure>

              <figure className="plate">
                <figcaption className="plate-row border-b hairline">
                  <span>
                    <strong>Error</strong> / Mean squared error by number of trees. Click or drag to pick.
                  </span>
                </figcaption>
                <div className="px-2 pt-4 sm:px-4">
                  <LossChart
                    train={result.trainLoss}
                    test={result.testLoss}
                    current={trees}
                    best={best}
                    onPick={(count) => {
                      setPlaying(false)
                      setTrees(count)
                    }}
                    height={smallHeight}
                  />
                </div>
                <div className="plate-row border-t hairline dag-legend">
                  <Key kind="loss-train">Train</Key>
                  <Key kind="loss-test">Test</Key>
                  <Key kind="best">Lowest test error</Key>
                </div>
              </figure>
            </div>

            <section className="plate" aria-labelledby="rules-title">
              <div className="plate-row border-b hairline">
                <span id="rules-title">
                  <strong>Tree {shownTree} as rules</strong> / {leavesOf(tree)} {leavesOf(tree) === 1 ? 'leaf' : 'leaves'}, each the mean residual of its points, scaled by the learning rate of {settings.rate}
                </span>
              </div>
              <div className="overflow-x-auto px-4 py-2 sm:px-5">
                <TreeRules tree={tree} rate={settings.rate} />
              </div>
            </section>
          </div>
        )}

        {section === 'how' && <HowItWorks />}
        {section === 'practice' && <InPractice onTry={apply} />}
      </div>
    </section>
  )
}

function Ledger({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-16 gap-y-6 border-t hairline py-10 sm:py-12 lg:grid-cols-12">
      <h2 className="display-heading text-2xl lg:col-span-4">{title}</h2>
      <div className="lg:col-span-8">{children}</div>
    </section>
  )
}

const loop: { formula: ReactNode; text: string }[] = [
  {
    formula: (
      <>
        <var>F</var>
        <sub>0</sub>(<var>x</var>) = mean(<var>y</var>)
      </>
    ),
    text: 'Start with a model that predicts the average for every x.',
  },
  {
    formula: (
      <>
        <var>r</var>
        <sub>i</sub> = <var>y</var>
        <sub>i</sub> − <var>F</var>
        <sub>m−1</sub>(<var>x</var>
        <sub>i</sub>)
      </>
    ),
    text: 'Work out what the model still gets wrong at each training point. For squared error, these residuals are exactly the negative gradient of the loss, which is where the name comes from.',
  },
  {
    formula: (
      <>
        <var>h</var>
        <sub>m</sub> = tree fit to (<var>x</var>
        <sub>i</sub>, <var>r</var>
        <sub>i</sub>)
      </>
    ),
    text: 'Fit a small regression tree to the residuals. Each split is the threshold that most reduces squared error, and each leaf predicts the mean residual of its points.',
  },
  {
    formula: (
      <>
        <var>F</var>
        <sub>m</sub> = <var>F</var>
        <sub>m−1</sub> + <var>ν</var> · <var>h</var>
        <sub>m</sub>
      </>
    ),
    text: 'Add the tree, shrunk by the learning rate ν. Then repeat with the new residuals.',
  },
]

function HowItWorks() {
  return (
    <div>
      <Ledger title="The loop">
        <ol className="border-t hairline">
          {loop.map((step, index) => (
            <li key={index} className="grid gap-x-6 gap-y-2 border-b hairline py-4 sm:grid-cols-[3rem_13rem_minmax(0,1fr)]">
              <span className="annot sm:pt-1">{String(index + 1).padStart(2, '0')}</span>
              <span className="boost-formula">{step.formula}</span>
              <p className="body-copy">{step.text}</p>
            </li>
          ))}
        </ol>
      </Ledger>

      <Ledger title="A tree in one dimension">
        <p className="body-copy max-w-[62ch] text-lg">
          With a single input, a tree of depth d cuts the x axis into at most 2<sup>d</sup> intervals and predicts one number in each. A leaf needs at least {MIN_LEAF} training points, so a tree can stop short of its full depth. Splits fall halfway between neighboring training points, so nothing changes between them, and nothing changes past the last one either. That is why the model goes flat beyond x = {X_DATA_MAX}.
        </p>
      </Ledger>

      <Ledger title="Learning rate and tree count">
        <p className="body-copy max-w-[62ch] text-lg">
          The learning rate scales every tree before it is added. At 1, each tree corrects the residuals in one go and the model chases the noise quickly. At 0.1, each tree moves the model a tenth of the way, so it takes about ten times as many trees, but the steps average out and the fit is usually better. The two settings trade against each other, which is why libraries tune them together and stop early on a validation set.
        </p>
      </Ledger>

      <Ledger title="Checked against scikit-learn">
        <p className="body-copy max-w-[62ch] text-lg">
          The algorithm here is plain gradient boosting with squared error, the same as scikit-learn&apos;s GradientBoostingRegressor with that loss. On all three datasets, across learning rates and depths, both give the same training and test error after every tree, down to floating-point rounding.
        </p>
      </Ledger>

      <Ledger title="What the libraries add">
        <dl className="spec">
          <div>
            <dt>XGBoost</dt>
            <dd>Uses the second derivative of the loss as well as the first, and penalizes leaf values and leaf count to regularize each tree.</dd>
          </div>
          <div>
            <dt>LightGBM</dt>
            <dd>Bins each feature into a histogram so split search is fast, and grows trees leaf by leaf, always splitting the leaf that helps most.</dd>
          </div>
          <div>
            <dt>CatBoost</dt>
            <dd>Uses symmetric trees, with the same split across a whole level, and ordered boosting to keep each row&apos;s own target out of its training signal.</dd>
          </div>
        </dl>
        <p className="apple-copy mt-5 max-w-[62ch]">
          All three still follow the loop above: fit a tree to the gradient, shrink it, add it.
        </p>
      </Ledger>
    </div>
  )
}

function InPractice({ onTry }: { onTry: (settings: Settings, trees: number) => void }) {
  const lessons = useMemo(() => {
    const run = (settings: Settings) => buildModel(settings)
    const fast = run({ ...defaults, rate: 1 })
    const slow = run({ ...defaults, rate: 0.1 })
    const deep = run({ ...defaults, noise: 2, depth: 4, rate: 0.3 })
    const ramp = run({ ...defaults, dataset: 'ramp', noise: 0 })
    const noisy = run({ ...defaults, noise: 2 })
    const rampTruth = datasets.find((item) => item.id === 'ramp')?.truth ?? (() => 0)
    const rampEnd = ramp.cumulative[MAX_TREES][ramp.reps.length - 1]
    return { fast, slow, deep, ramp, noisy, rampEnd, rampTrue: rampTruth(X_MAX), rampAtData: rampTruth(X_DATA_MAX) }
  }, [])
  const { fast, slow, deep, noisy } = lessons
  const loss = (model: Model, trees: number) => model.result.testLoss[trees].toFixed(3)
  const worse = Math.round((deep.result.testLoss[MAX_TREES] / deep.result.testLoss[deep.best] - 1) * 100)

  const items: { title: string; body: string; settings: Settings; trees: number; action: string }[] = [
    {
      title: 'Smaller steps, more trees',
      body: `On the wave with medium noise, a learning rate of 1 reaches its lowest test error, ${loss(fast, fast.best)}, after ${fast.best} trees. A rate of 0.1 needs ${slow.best} trees and gets to ${loss(slow, slow.best)}. Big steps overshoot and fit noise; small ones average it out.`,
      settings: { ...defaults, rate: 1 },
      trees: fast.best,
      action: 'Show the learning rate of 1',
    },
    {
      title: 'Stop when test error turns',
      body: `With high noise, depth 4, and a rate of 0.3, test error bottoms out at ${loss(deep, deep.best)} after ${deep.best} trees. By ${MAX_TREES} trees it is ${worse}% worse, while training error keeps falling. Early stopping on held-out data is how you pick the tree count.`,
      settings: { ...defaults, noise: 2, depth: 4, rate: 0.3 },
      trees: MAX_TREES,
      action: 'Show the overfit model',
    },
    {
      title: 'Trees do not extrapolate',
      body: `On the ramp, the true line reaches ${lessons.rampTrue.toFixed(2)} at x = ${X_MAX}, but the model stays at ${lessons.rampEnd.toFixed(2)}, about where the training data ends (${lessons.rampAtData.toFixed(2)} at x = ${X_DATA_MAX}). A tree only knows the ranges it was trained on. For prices, that is a reason to model returns or changes rather than levels, so a trend past the training range does not flatten out.`,
      settings: { ...defaults, dataset: 'ramp', noise: 0 },
      trees: MAX_TREES,
      action: 'Show the ramp',
    },
    {
      title: 'Noise sets a floor',
      body: `With high noise the points scatter around the truth with a variance of ${(noiseLevels[2].sigma ** 2).toFixed(2)}. No model can beat that on new data, and the best test error here is ${loss(noisy, noisy.best)}. When test error stops improving near the noise level, more trees or deeper trees will not help.`,
      settings: { ...defaults, noise: 2 },
      trees: noisy.best,
      action: 'Show the noisy wave',
    },
  ]

  return (
    <div>
      {items.map((item) => (
        <Ledger key={item.title} title={item.title}>
          <p className="body-copy max-w-[62ch] text-lg">{item.body}</p>
          <button type="button" className="ghost-link mt-5" onClick={() => onTry(item.settings, item.trees)}>
            {item.action}
          </button>
        </Ledger>
      ))}
    </div>
  )
}
