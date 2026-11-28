/**
 * A small DAG scheduler, modeled on Airflow's task semantics: trigger
 * rules, retries with a delay, branching that skips the path not taken, a
 * fixed number of worker slots, and a run state decided by the leaf tasks.
 *
 * Time moves in whole ticks (one tick is one simulated minute). Everything
 * here is deterministic: a run depends only on the pipeline and options.
 * Functions never mutate the run they are given.
 */

export type TriggerRule = 'all_success' | 'all_done' | 'one_failed' | 'none_failed_min_one_success'

/** How a task behaves when it finishes: fine, fails once, or fails every time. */
export type Fault = 'healthy' | 'flaky' | 'broken'

export type TaskState =
  | 'none'
  | 'queued'
  | 'running'
  | 'up_for_retry'
  | 'success'
  | 'failed'
  | 'upstream_failed'
  | 'skipped'

export interface TaskSpec {
  id: string
  upstream: string[]
  /** Minutes per attempt. */
  duration: number
  /** Extra attempts after the first failure. */
  retries: number
  /** Minutes to wait before a retry. */
  retryDelay: number
  rule: TriggerRule
  /** A branch task follows one downstream task and skips the others. */
  branch?: { monthEnd: string; otherwise: string }
  does: string
}

export interface RunOptions {
  /** Tasks that can run at the same time. */
  slots: number
  /** Which way the branch goes. */
  monthEnd: boolean
  faults: Record<string, Fault>
  /** Trigger rule overrides, by task. */
  rules: Record<string, TriggerRule>
}

export interface TaskRun {
  state: TaskState
  /** Attempts started since the task was last cleared. */
  attempt: number
  /** Minutes left in the running attempt. */
  remaining: number
  retryAt: number | null
  queuedAt: number | null
}

export type SegmentKind = 'queued' | 'running' | 'retry'

/** One bar on the run timeline. An open segment has no end yet. */
export interface Segment {
  task: string
  kind: SegmentKind
  start: number
  end: number | null
  outcome?: 'success' | 'failed'
}

export interface LogEntry {
  id: number
  tick: number
  task: string | null
  text: string
  tone: TaskState | 'run'
}

export type RunStatus = 'running' | 'success' | 'failed'

export interface Run {
  tick: number
  tasks: Record<string, TaskRun>
  segments: Segment[]
  log: LogEntry[]
  /** The downstream task each finished branch chose. */
  choices: Record<string, string>
  status: RunStatus
}

export const TERMINAL: ReadonlySet<TaskState> = new Set(['success', 'failed', 'upstream_failed', 'skipped'])

type Verdict = 'wait' | 'ready' | 'skipped' | 'upstream_failed'

/** Whether a task can run yet, given its trigger rule and its parents' states. */
export function evaluate(rule: TriggerRule, upstream: TaskState[]): Verdict {
  if (upstream.length === 0) return 'ready'
  const count = (states: TaskState[]) => upstream.filter((state) => states.includes(state)).length
  const succeeded = count(['success'])
  const failed = count(['failed', 'upstream_failed'])
  const done = count(['success', 'failed', 'upstream_failed', 'skipped'])
  const all = upstream.length

  switch (rule) {
    case 'all_success':
      if (failed > 0) return 'upstream_failed'
      if (count(['skipped']) > 0) return 'skipped'
      return succeeded === all ? 'ready' : 'wait'
    case 'all_done':
      return done === all ? 'ready' : 'wait'
    case 'one_failed':
      // Fires as soon as one parent fails; skipped once none can.
      if (failed > 0) return 'ready'
      return done === all ? 'skipped' : 'wait'
    case 'none_failed_min_one_success':
      if (failed > 0) return 'upstream_failed'
      if (done < all) return 'wait'
      return succeeded > 0 ? 'ready' : 'skipped'
  }
}

const freshTask = (): TaskRun => ({ state: 'none', attempt: 0, remaining: 0, retryAt: null, queuedAt: null })

export interface Scheduler {
  specs: TaskSpec[]
  byId: ReadonlyMap<string, TaskSpec>
  downstream: ReadonlyMap<string, string[]>
  /** Tasks with no downstream; they decide the run's state. */
  leaves: string[]
  /** Longest path from a root, for layout. */
  depth: ReadonlyMap<string, number>
  ruleOf: (id: string, options: RunOptions) => TriggerRule
  start: (options: RunOptions) => Run
  step: (run: Run, options: RunOptions) => Run
  /** Re-evaluate at the current tick after options change. */
  refresh: (run: Run, options: RunOptions) => Run
  /** Clear failed tasks and everything downstream of them, like Airflow's Clear. */
  clearFailed: (run: Run, options: RunOptions) => Run
  /** Play the run forward to its end, for the projected finish. */
  finish: (run: Run, options: RunOptions) => Run
}

export function createScheduler(specs: TaskSpec[]): Scheduler {
  const byId = new Map(specs.map((spec) => [spec.id, spec]))
  const downstream = new Map(specs.map((spec) => [spec.id, [] as string[]]))
  for (const spec of specs) {
    for (const parent of spec.upstream) {
      const children = downstream.get(parent)
      if (!children) throw new Error(`${spec.id} depends on unknown task ${parent}`)
      children.push(spec.id)
    }
  }

  // Specs are listed parents first; check that rather than trust it.
  const index = new Map(specs.map((spec, position) => [spec.id, position]))
  for (const spec of specs) {
    for (const parent of spec.upstream) {
      if ((index.get(parent) ?? 0) >= (index.get(spec.id) ?? 0)) {
        throw new Error(`${parent} must be listed before ${spec.id}`)
      }
    }
  }

  const depth = new Map<string, number>()
  for (const spec of specs) {
    depth.set(spec.id, Math.max(-1, ...spec.upstream.map((parent) => depth.get(parent) ?? 0)) + 1)
  }

  const leaves = specs.filter((spec) => downstream.get(spec.id)?.length === 0).map((spec) => spec.id)

  const descendants = (id: string): Set<string> => {
    const found = new Set<string>()
    const visit = (current: string) => {
      for (const child of downstream.get(current) ?? []) {
        if (!found.has(child)) {
          found.add(child)
          visit(child)
        }
      }
    }
    visit(id)
    return found
  }

  const ruleOf = (id: string, options: RunOptions) => options.rules[id] ?? byId.get(id)?.rule ?? 'all_success'

  const log = (run: Run, task: string | null, text: string, tone: LogEntry['tone']) => {
    run.log.push({ id: run.log.length, tick: run.tick, task, text, tone })
  }

  const openSegment = (run: Run, task: string, kind: SegmentKind) =>
    [...run.segments].reverse().find((segment) => segment.task === task && segment.kind === kind && segment.end === null)

  const closeSegment = (run: Run, task: string, kind: SegmentKind, outcome?: Segment['outcome']) => {
    const segment = openSegment(run, task, kind)
    if (!segment) return
    segment.end = run.tick
    if (outcome) segment.outcome = outcome
    // A task that starts the moment it is queued never waited.
    if (segment.end === segment.start && kind === 'queued') {
      run.segments.splice(run.segments.indexOf(segment), 1)
    }
  }

  const attemptsOf = (spec: TaskSpec) => spec.retries + 1

  /** Resolve every waiting task, then start queued tasks while slots are free. */
  const settle = (run: Run, options: RunOptions) => {
    let changed = true
    while (changed) {
      changed = false
      for (const spec of specs) {
        const task = run.tasks[spec.id]
        if (task.state !== 'none') continue

        const brancher = spec.upstream.find((parent) => run.choices[parent] && run.choices[parent] !== spec.id)
        if (brancher) {
          task.state = 'skipped'
          log(run, spec.id, `skipped: ${brancher} followed ${run.choices[brancher]}`, 'skipped')
          changed = true
          continue
        }

        const rule = ruleOf(spec.id, options)
        const verdict = evaluate(rule, spec.upstream.map((parent) => run.tasks[parent].state))
        if (verdict === 'wait') continue
        changed = true
        if (verdict === 'ready') {
          task.state = 'queued'
          task.queuedAt = run.tick
          run.segments.push({ task: spec.id, kind: 'queued', start: run.tick, end: null })
        } else if (verdict === 'skipped') {
          task.state = 'skipped'
          log(run, spec.id, `skipped by its trigger rule, ${rule}`, 'skipped')
        } else {
          task.state = 'upstream_failed'
          log(run, spec.id, 'upstream failed', 'upstream_failed')
        }
      }
    }

    let free = options.slots - specs.filter((spec) => run.tasks[spec.id].state === 'running').length
    const queued = specs
      .filter((spec) => run.tasks[spec.id].state === 'queued')
      .sort((a, b) => (run.tasks[a.id].queuedAt ?? 0) - (run.tasks[b.id].queuedAt ?? 0))
    for (const spec of queued) {
      if (free <= 0) break
      free -= 1
      const task = run.tasks[spec.id]
      closeSegment(run, spec.id, 'queued')
      task.state = 'running'
      task.attempt += 1
      task.remaining = spec.duration
      run.segments.push({ task: spec.id, kind: 'running', start: run.tick, end: null })
      log(run, spec.id, `started, attempt ${task.attempt} of ${attemptsOf(spec)}`, 'running')
    }

    if (run.status === 'running' && specs.every((spec) => TERMINAL.has(run.tasks[spec.id].state))) {
      const failedLeaf = leaves.find((leaf) => ['failed', 'upstream_failed'].includes(run.tasks[leaf].state))
      run.status = failedLeaf ? 'failed' : 'success'
      log(
        run,
        null,
        failedLeaf
          ? `Run failed: leaf task ${failedLeaf} is ${run.tasks[failedLeaf].state.replace('_', ' ')}`
          : 'Run succeeded: no leaf task failed',
        'run',
      )
    }
  }

  const start = (options: RunOptions): Run => {
    const run: Run = {
      tick: 0,
      tasks: Object.fromEntries(specs.map((spec) => [spec.id, freshTask()])),
      segments: [],
      log: [],
      choices: {},
      status: 'running',
    }
    log(run, null, 'Run started', 'run')
    settle(run, options)
    return run
  }

  const step = (previous: Run, options: RunOptions): Run => {
    if (previous.status !== 'running') return previous
    const run = structuredClone(previous)
    run.tick += 1

    for (const spec of specs) {
      const task = run.tasks[spec.id]
      if (task.state !== 'running') continue
      task.remaining -= 1
      if (task.remaining > 0) continue

      const fault = options.faults[spec.id] ?? 'healthy'
      const fails = fault === 'broken' || (fault === 'flaky' && task.attempt === 1)
      closeSegment(run, spec.id, 'running', fails ? 'failed' : 'success')

      if (!fails) {
        task.state = 'success'
        if (spec.branch) {
          const chosen = options.monthEnd ? spec.branch.monthEnd : spec.branch.otherwise
          run.choices[spec.id] = chosen
          log(run, spec.id, `succeeded, following ${chosen}`, 'success')
        } else {
          log(run, spec.id, 'succeeded', 'success')
        }
      } else if (task.attempt <= spec.retries) {
        task.state = 'up_for_retry'
        task.retryAt = run.tick + Math.max(1, spec.retryDelay)
        run.segments.push({ task: spec.id, kind: 'retry', start: run.tick, end: null })
        log(run, spec.id, `failed attempt ${task.attempt} of ${attemptsOf(spec)}, retrying at t+${task.retryAt}`, 'up_for_retry')
      } else {
        task.state = 'failed'
        log(
          run,
          spec.id,
          spec.retries === 0 ? 'failed, no retries configured' : `failed attempt ${task.attempt} of ${attemptsOf(spec)}, no retries left`,
          'failed',
        )
      }
    }

    for (const spec of specs) {
      const task = run.tasks[spec.id]
      if (task.state === 'up_for_retry' && task.retryAt !== null && task.retryAt <= run.tick) {
        closeSegment(run, spec.id, 'retry')
        task.state = 'none'
        task.retryAt = null
      }
    }

    settle(run, options)
    return run
  }

  const refresh = (previous: Run, options: RunOptions): Run => {
    if (previous.status !== 'running') return previous
    const run = structuredClone(previous)
    settle(run, options)
    return run
  }

  const clearFailed = (previous: Run, options: RunOptions): Run => {
    const failed = specs.filter((spec) => previous.tasks[spec.id].state === 'failed').map((spec) => spec.id)
    if (failed.length === 0) return previous
    const run = structuredClone(previous)
    const targets = new Set(failed)
    for (const id of failed) descendants(id).forEach((child) => targets.add(child))
    const cleared = specs.map((spec) => spec.id).filter((id) => targets.has(id))
    for (const id of cleared) {
      run.tasks[id] = freshTask()
      delete run.choices[id]
    }
    run.status = 'running'
    log(run, null, `Cleared ${cleared.join(', ')}`, 'run')
    settle(run, options)
    return run
  }

  const finish = (previous: Run, options: RunOptions): Run => {
    let run = previous
    // Every tick either advances a running task or releases a retry, so this ends;
    // the guard only protects against a malformed pipeline.
    for (let guard = 0; run.status === 'running' && guard < 1000; guard += 1) {
      run = step(run, options)
    }
    return run
  }

  return { specs, byId, downstream, leaves, depth, ruleOf, start, step, refresh, clearFailed, finish }
}
