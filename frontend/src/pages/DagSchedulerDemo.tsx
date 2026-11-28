import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import AccountTreeIcon from '@mui/icons-material/AccountTree'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import LightbulbIcon from '@mui/icons-material/Lightbulb'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import SkipNextIcon from '@mui/icons-material/SkipNext'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import ReplayIcon from '@mui/icons-material/Replay'
import DemoHeader from '../components/DemoHeader'
import DemoTabs from '../components/DemoTabs'
import DagGraph from '../components/dag/DagGraph'
import RunTimeline from '../components/dag/RunTimeline'
import { faultName, ruleMeaning, stateColor, stateLine, stateMeaning, stateName } from '../components/dag/states'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { scrollToTabs } from '../utils/motion'
import { defaultOptions, financePipeline, scenarios, type Scenario } from '../data/financePipeline'
import {
  createScheduler,
  type Fault,
  type Run,
  type RunOptions,
  type TaskState,
  type TriggerRule,
} from '../utils/dagScheduler'

const scheduler = createScheduler(financePipeline)

type SectionId = 'simulator' | 'how' | 'practice'

const sections: { id: SectionId; label: string; icon: typeof AccountTreeIcon }[] = [
  { id: 'simulator', label: 'Simulator', icon: AccountTreeIcon },
  { id: 'how', label: 'How it works', icon: MenuBookIcon },
  { id: 'practice', label: 'In practice', icon: LightbulbIcon },
]

const speeds = [
  { label: '1x', ms: 700 },
  { label: '2x', ms: 350 },
  { label: '4x', ms: 175 },
]

const slotChoices = [1, 2, 4]
const rules: TriggerRule[] = ['all_success', 'all_done', 'one_failed', 'none_failed_min_one_success']
const faults: Fault[] = ['healthy', 'flaky', 'broken']
const legendStates: TaskState[] = ['none', 'queued', 'running', 'up_for_retry', 'success', 'failed', 'upstream_failed', 'skipped']

const optionsFor = (scenario: Scenario, slots: number): RunOptions => ({
  slots,
  monthEnd: scenario.monthEnd ?? false,
  faults: { ...scenario.faults },
  rules: { ...scenario.rules },
})

/** A row of mutually exclusive buttons in the demo's segmented style. */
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
          <button
            key={option}
            type="button"
            className="demo-tab"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {name(option)}
          </button>
        ))}
      </div>
    </div>
  )
}

function StatusDot({ tone }: { tone: TaskState | 'run' }) {
  return <span aria-hidden="true" className="dag-dot" style={{ '--state-color': stateColor[tone] } as CSSProperties} />
}

export default function DagSchedulerDemo() {
  const [section, setSection] = useState<SectionId>('simulator')
  const [scenarioId, setScenarioId] = useState(scenarios[0].id)
  const [options, setOptions] = useState<RunOptions>(defaultOptions)
  const [run, setRun] = useState<Run>(() => scheduler.start(defaultOptions))
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(speeds[0].label)
  const [selected, setSelected] = useState(scenarios[0].focus)
  const vertical = !useMediaQuery('(min-width: 64rem)')

  const scenario = scenarios.find((item) => item.id === scenarioId) ?? scenarios[0]
  const spec = scheduler.byId.get(selected) ?? financePipeline[0]
  const task = run.tasks[spec.id]
  const done = run.status !== 'running'
  const projected = useMemo(() => scheduler.finish(run, options), [run, options])
  const horizon = Math.max(15, Math.ceil((projected.tick + 1) / 5) * 5)

  // Advance one tick per interval while playing; stop when the run ends.
  useEffect(() => {
    if (!playing) return
    if (done) {
      setPlaying(false)
      return
    }
    const delay = speeds.find((item) => item.label === speed)?.ms ?? 700
    const timer = window.setTimeout(() => setRun((current) => scheduler.step(current, options)), delay)
    return () => window.clearTimeout(timer)
  }, [playing, done, run, options, speed])

  /** Change options and let waiting tasks react at the current minute. */
  const updateOptions = useCallback(
    (change: (current: RunOptions) => RunOptions) => {
      const next = change(options)
      setOptions(next)
      setRun((value) => scheduler.refresh(value, next))
    },
    [options],
  )

  const loadScenario = (next: Scenario) => {
    const nextOptions = optionsFor(next, options.slots)
    setScenarioId(next.id)
    setOptions(nextOptions)
    setRun(scheduler.start(nextOptions))
    setSelected(next.focus)
    if (section !== 'simulator') {
      setSection('simulator')
      scrollToTabs()
    }
    setPlaying(true)
  }

  const restart = () => {
    setRun(scheduler.start(options))
    setPlaying(false)
  }

  const clearFailed = () => {
    setRun((current) => scheduler.clearFailed(current, options))
    setPlaying(true)
  }

  const failedTasks = financePipeline.filter((item) => run.tasks[item.id].state === 'failed')
  const stillBroken = failedTasks.filter((item) => options.faults[item.id] === 'broken')
  const running = financePipeline.filter((item) => run.tasks[item.id].state === 'running').length
  const queued = financePipeline.filter((item) => run.tasks[item.id].state === 'queued').length

  const statusText =
    run.status === 'running' ? 'Running' : run.status === 'success' ? 'Run succeeded' : 'Run failed'

  return (
    <section className="apple-page pb-24 pt-14">
      <div className="apple-section">
        <DemoHeader
          kind="dag"
          lede="I used to run ETL pipelines in Airflow. This simulates how a scheduler moves work through a DAG: what waits, what retries, what gets skipped, and how one failure spreads. Break a task and watch what happens downstream."
        />

        <DemoTabs sections={sections} active={section} onChange={setSection} />

        {section === 'simulator' && (
          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Scenarios">
                {scenarios.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="dag-scenario"
                    aria-pressed={item.id === scenarioId}
                    onClick={() => loadScenario(item)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
              <p className="apple-copy mt-3 max-w-[70ch]">{scenario.summary}</p>
            </div>

            <div className="plate">
              <div className="plate-row border-b hairline">
                <span className="inline-flex items-center gap-2">
                  <StatusDot tone={run.status === 'running' ? 'running' : run.status === 'success' ? 'success' : 'failed'} />
                  <strong>{statusText}</strong>
                  <span>/ daily_finance_refresh</span>
                </span>
                <span className="tabular-nums">
                  t+{run.tick} min / {running} running, {queued} queued / {done ? 'finished' : `ends about t+${projected.tick}`}
                </span>
              </div>
              <p className="visually-hidden" aria-live="polite">
                {done ? `${statusText} at minute ${run.tick}.` : ''}
              </p>

              <div className="plate-row border-b hairline dag-controls">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="fig-toggle inline-flex items-center gap-1.5"
                    onClick={() => setPlaying((value) => !value)}
                    disabled={done}
                  >
                    {playing ? <PauseIcon aria-hidden="true" sx={{ fontSize: 16 }} /> : <PlayArrowIcon aria-hidden="true" sx={{ fontSize: 16 }} />}
                    {playing ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    className="fig-toggle inline-flex items-center gap-1.5"
                    onClick={() => {
                      setPlaying(false)
                      setRun((current) => scheduler.step(current, options))
                    }}
                    disabled={done}
                  >
                    <SkipNextIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                    Step a minute
                  </button>
                  <button type="button" className="fig-toggle inline-flex items-center gap-1.5" onClick={restart}>
                    <RestartAltIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                    Restart
                  </button>
                  <button
                    type="button"
                    className="fig-toggle inline-flex items-center gap-1.5"
                    onClick={clearFailed}
                    disabled={failedTasks.length === 0}
                  >
                    <ReplayIcon aria-hidden="true" sx={{ fontSize: 16 }} />
                    Clear failed
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Segmented label="Slots" values={slotChoices} value={options.slots} name={String} onChange={(slots) => updateOptions((current) => ({ ...current, slots }))} />
                  <Segmented label="Speed" values={speeds.map((item) => item.label)} value={speed} name={(value) => value} onChange={setSpeed} />
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={options.monthEnd}
                      onChange={(event) => updateOptions((current) => ({ ...current, monthEnd: event.target.checked }))}
                    />
                    Month end
                  </label>
                </div>
              </div>

              <div className="relative isolate overflow-hidden bg-well px-3 py-6 sm:px-6">
                <span aria-hidden="true" className="sheet-grid absolute inset-0 -z-10" />
                <DagGraph
                  scheduler={scheduler}
                  run={run}
                  options={options}
                  selected={selected}
                  onSelect={setSelected}
                  vertical={vertical}
                />
              </div>

              {done && failedTasks.length > 0 && (
                <p className="plate-row border-t hairline">
                  {stillBroken.length > 0
                    ? `${stillBroken.map((item) => item.id).join(', ')} is still set to always fail. Set it to healthy in the inspector, then clear it.`
                    : 'The fault is fixed. Clear failed reruns the failed tasks and everything downstream of them.'}
                </p>
              )}

              <ul className="plate-row border-t hairline dag-legend" aria-label="Task states">
                {legendStates.map((state) => (
                  <li key={state} className="inline-flex items-center gap-1.5">
                    <StatusDot tone={state} />
                    {stateName[state]}
                  </li>
                ))}
              </ul>
            </div>

            <figure className="plate">
              <figcaption className="plate-row border-b hairline">
                <span>
                  <strong>Timeline</strong> / One bar per attempt, minutes from the start of the run
                </span>
                <span className="dag-legend">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="gantt-key" data-kind="queued" /> Queued
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="gantt-key" data-kind="retry" /> Retry wait
                  </span>
                </span>
              </figcaption>
              <div className="px-4 py-4 sm:px-5">
                <RunTimeline scheduler={scheduler} run={run} horizon={horizon} />
              </div>
            </figure>

            <div className="grid gap-6 lg:grid-cols-12">
              <section className="plate lg:col-span-5" aria-labelledby="inspector-title">
                <div className="plate-row border-b hairline">
                  <span>
                    <strong>Inspector</strong> / Select a task in the graph
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  <h2 id="inspector-title" className="inline-flex items-center gap-2 font-mono text-lg text-ink">
                    <StatusDot tone={task.state} />
                    {spec.id}
                  </h2>
                  <p className="body-copy mt-2">{spec.does}</p>
                  <dl className="spec mt-5">
                    <div>
                      <dt>State</dt>
                      <dd>
                        {stateName[task.state]}
                        {stateLine(spec, task, run.tick) !== stateName[task.state].toLowerCase() && (
                          <span className="text-muted">, {stateLine(spec, task, run.tick)}</span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Upstream</dt>
                      <dd>{spec.upstream.length > 0 ? spec.upstream.join(', ') : 'None. It starts when the run does.'}</dd>
                    </div>
                    <div>
                      <dt>Runs for</dt>
                      <dd>{spec.duration} min</dd>
                    </div>
                    <div>
                      <dt>Retries</dt>
                      <dd>
                        {spec.retries === 0
                          ? 'None'
                          : `${spec.retries}, ${spec.retryDelay} min apart`}
                      </dd>
                    </div>
                  </dl>

                  <fieldset className="mt-6">
                    <legend className="annot">What happens when it finishes</legend>
                    <div className="demo-tabs dag-segmented mt-2" role="group" aria-label={`Fault for ${spec.id}`}>
                      {faults.map((fault) => (
                        <button
                          key={fault}
                          type="button"
                          className="demo-tab"
                          aria-pressed={(options.faults[spec.id] ?? 'healthy') === fault}
                          onClick={() => updateOptions((current) => ({ ...current, faults: { ...current.faults, [spec.id]: fault } }))}
                        >
                          {faultName[fault]}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="mt-6">
                    <label htmlFor="dag-rule" className="annot block">
                      Trigger rule
                    </label>
                    <select
                      id="dag-rule"
                      className="dag-select mt-2"
                      value={scheduler.ruleOf(spec.id, options)}
                      disabled={spec.upstream.length === 0}
                      onChange={(event) =>
                        updateOptions((current) => ({
                          ...current,
                          rules: { ...current.rules, [spec.id]: event.target.value as TriggerRule },
                        }))
                      }
                    >
                      {rules.map((rule) => (
                        <option key={rule} value={rule}>
                          {rule}
                          {rule === spec.rule ? ' (default)' : ''}
                        </option>
                      ))}
                    </select>
                    <p className="apple-copy mt-2 text-sm">
                      {spec.upstream.length === 0
                        ? 'A root task has no parents, so its rule never matters.'
                        : ruleMeaning[scheduler.ruleOf(spec.id, options)]}
                    </p>
                  </div>
                </div>
              </section>

              <section className="plate lg:col-span-7" aria-labelledby="log-title">
                <div className="plate-row border-b hairline">
                  <span id="log-title">
                    <strong>Event log</strong> / Newest first
                  </span>
                  <span>{run.log.length} events</span>
                </div>
                <ol className="dag-log" tabIndex={0} aria-label="Event log, newest first">
                  {[...run.log].reverse().map((entry) => (
                    <li key={entry.id} className="dag-log-row">
                      <span className="annot tabular-nums">t+{entry.tick}</span>
                      <StatusDot tone={entry.tone} />
                      <span className="min-w-0">
                        {entry.task && <span className="font-mono text-ink">{entry.task} </span>}
                        <span className={entry.task ? 'text-body' : 'font-medium text-ink'}>{entry.text}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </div>
        )}

        {section === 'how' && <HowItWorks />}
        {section === 'practice' && <InPractice onTry={loadScenario} />}
      </div>
    </section>
  )
}

/** A ruled section: heading on the left, content on the right. */
function Ledger({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-16 gap-y-6 border-t hairline py-10 sm:py-12 lg:grid-cols-12">
      <h2 className="display-heading text-2xl lg:col-span-4">{title}</h2>
      <div className="lg:col-span-8">{children}</div>
    </section>
  )
}

const loop = [
  'Count down every running attempt. When one reaches zero it succeeds or fails. A failure with retries left becomes up for retry, with a time to try again.',
  'Release retries whose wait is over. They go back to waiting, like a task that has not run yet.',
  'Check every waiting task against its trigger rule and its parents. It becomes queued, skipped, or upstream failed, or it keeps waiting. Repeat until nothing changes, so a failure spreads all the way down in one minute.',
  'Start queued tasks, oldest first, until the slots are full.',
]

function HowItWorks() {
  return (
    <div>
      <Ledger title="The loop">
        <p className="body-copy max-w-[62ch] text-lg">
          The simulator moves in whole minutes. Each minute it does four things, in this order. Airflow&apos;s scheduler works on the same idea, with a database and workers in place of a loop in your browser.
        </p>
        <ol className="mt-6 border-t hairline">
          {loop.map((text, index) => (
            <li key={text} className="grid gap-x-6 gap-y-1 border-b hairline py-4 sm:grid-cols-[3rem_minmax(0,1fr)]">
              <span className="annot sm:pt-0.5">{String(index + 1).padStart(2, '0')}</span>
              <p className="body-copy">{text}</p>
            </li>
          ))}
        </ol>
        <p className="apple-copy mt-5 max-w-[62ch]">
          The run is over when every task has finished, one way or another. Like Airflow, the run state comes from the leaf tasks, the ones with nothing downstream: if any leaf failed or is upstream failed, the run failed.
        </p>
      </Ledger>

      <Ledger title="Task states">
        <dl className="spec">
          {legendStates.map((state) => (
            <div key={state}>
              <dt className="inline-flex items-center gap-2">
                <StatusDot tone={state} />
                {stateName[state]}
              </dt>
              <dd>{stateMeaning[state]}</dd>
            </div>
          ))}
        </dl>
      </Ledger>

      <Ledger title="Trigger rules">
        <p className="body-copy max-w-[62ch] text-lg">
          A trigger rule decides when a task may run, based only on the states of its direct parents. These four are a subset of Airflow&apos;s, with the same names and behavior.
        </p>
        <dl className="spec mt-6">
          {rules.map((rule) => (
            <div key={rule}>
              <dt className="break-all">{rule}</dt>
              <dd>{ruleMeaning[rule]}</dd>
            </div>
          ))}
        </dl>
        <p className="apple-copy mt-5 max-w-[62ch]">
          Branching works differently. When is_month_end succeeds, it marks the child it did not choose as skipped. The skip then travels down through each child&apos;s trigger rule.
        </p>
      </Ledger>

      <Ledger title="What it leaves out">
        <p className="body-copy max-w-[62ch] text-lg">
          One run at a time, one pool of slots, and fixed durations. A real scheduler adds pools per resource, priority weights, sensors that wait on outside events, timeouts and SLAs, and backfills that run many dates at once. None of those change how states and trigger rules work, which is the part this demo is for.
        </p>
      </Ledger>
    </div>
  )
}

function InPractice({ onTry }: { onTry: (scenario: Scenario) => void }) {
  const byId = (id: string) => scenarios.find((item) => item.id === id) as Scenario
  const finishWith = (slots: number) => scheduler.finish(scheduler.start({ ...defaultOptions, slots }), { ...defaultOptions, slots }).tick

  const lessons: { title: string; body: string; scenario: string }[] = [
    {
      title: 'Retry what is temporary',
      body: 'A source that times out will usually answer on the next try, so the extracts retry. A ledger that does not balance will fail the same way every time. Retrying a data check only delays the alert, which is why check_gl has no retries.',
      scenario: 'flaky',
    },
    {
      title: 'Make every task safe to run twice',
      body: 'Clear failed reruns the failed task and everything downstream. If a load appends rows, a rerun doubles them. Loads that overwrite one date at a time can be rerun as often as needed.',
      scenario: 'bad-data',
    },
    {
      title: 'Give a join the right trigger rule',
      body: 'After a branch, one parent of the join is always skipped. With the default all_success, the skip passes through and the reports never refresh. Every leaf is skipped or succeeded, so the run still reports success.',
      scenario: 'join-bug',
    },
    {
      title: 'Know what an alert task watches',
      body: 'one_failed looks only at direct parents. alert_team watches the early checks, so a failure in refresh_bi fails the run without sending a message. Alerts on the run itself, or a failure callback on every task, close that gap.',
      scenario: 'late-failure',
    },
  ]

  return (
    <div>
      {lessons.map((lesson) => (
        <Ledger key={lesson.title} title={lesson.title}>
          <p className="body-copy max-w-[62ch] text-lg">{lesson.body}</p>
          <button type="button" className="ghost-link mt-5" onClick={() => onTry(byId(lesson.scenario))}>
            Run {byId(lesson.scenario).title.toLowerCase()}
          </button>
        </Ledger>
      ))}
      <Ledger title="Slots set the pace, up to a point">
        <p className="body-copy max-w-[62ch] text-lg">
          The clean run takes {finishWith(1)} minutes with one slot, {finishWith(2)} with two, and {finishWith(4)} with four. Past two, the run is waiting on the longest chain of dependencies, not on slots, so more workers buy nothing.
        </p>
      </Ledger>
    </div>
  )
}
