import type { Fault, RunOptions, TaskSpec, TriggerRule } from '../utils/dagScheduler'

/**
 * A generic daily finance refresh for the DAG scheduler demo. It is a
 * teaching pipeline, not a copy of any real one. Durations are minutes.
 * Parents are listed before their children.
 */
export const financePipeline: TaskSpec[] = [
  {
    id: 'extract_gl',
    upstream: [],
    duration: 4,
    retries: 2,
    retryDelay: 2,
    rule: 'all_success',
    does: "Pull the day's general ledger entries from the source system.",
  },
  {
    id: 'extract_fx',
    upstream: [],
    duration: 1,
    retries: 2,
    retryDelay: 2,
    rule: 'all_success',
    does: "Fetch the day's exchange rates.",
  },
  {
    id: 'load_budget',
    upstream: [],
    duration: 2,
    retries: 1,
    retryDelay: 1,
    rule: 'all_success',
    does: 'Load the budget and forecast figures.',
  },
  {
    id: 'check_gl',
    upstream: ['extract_gl'],
    duration: 2,
    retries: 0,
    retryDelay: 0,
    rule: 'all_success',
    does: 'Data quality checks: debits equal credits and every account maps to a reporting line. No retries, since the same data fails the same way.',
  },
  {
    id: 'convert_fx',
    upstream: ['check_gl', 'extract_fx'],
    duration: 2,
    retries: 1,
    retryDelay: 1,
    rule: 'all_success',
    does: 'Convert local currency amounts to US dollars.',
  },
  {
    id: 'build_marts',
    upstream: ['convert_fx', 'load_budget'],
    duration: 3,
    retries: 1,
    retryDelay: 1,
    rule: 'all_success',
    does: 'Build the actual-versus-budget tables in the warehouse.',
  },
  {
    id: 'alert_team',
    upstream: ['check_gl', 'convert_fx'],
    duration: 1,
    retries: 0,
    retryDelay: 0,
    rule: 'one_failed',
    does: 'Message the team when the ledger checks or the currency conversion fail. It watches only those two tasks.',
  },
  {
    id: 'is_month_end',
    upstream: ['build_marts'],
    duration: 1,
    retries: 0,
    retryDelay: 0,
    rule: 'all_success',
    branch: { monthEnd: 'close_pack', otherwise: 'daily_flash' },
    does: 'Branch: build the month-end close package on the last day of the month, the daily flash report otherwise.',
  },
  {
    id: 'close_pack',
    upstream: ['is_month_end'],
    duration: 4,
    retries: 1,
    retryDelay: 1,
    rule: 'all_success',
    does: 'Build the month-end close package.',
  },
  {
    id: 'daily_flash',
    upstream: ['is_month_end'],
    duration: 1,
    retries: 1,
    retryDelay: 1,
    rule: 'all_success',
    does: 'Build the daily flash report.',
  },
  {
    id: 'refresh_bi',
    upstream: ['close_pack', 'daily_flash'],
    duration: 2,
    retries: 1,
    retryDelay: 2,
    rule: 'none_failed_min_one_success',
    does: 'Refresh the Power BI datasets. It joins the two branches, so it needs a rule that tolerates the skipped one.',
  },
]

export const defaultOptions: RunOptions = { slots: 2, monthEnd: false, faults: {}, rules: {} }

export interface Scenario {
  id: string
  title: string
  summary: string
  monthEnd?: boolean
  faults?: Record<string, Fault>
  rules?: Record<string, TriggerRule>
  /** The task to show in the inspector. */
  focus: string
}

export const scenarios: Scenario[] = [
  {
    id: 'clean',
    title: 'Clean run',
    summary: 'Everything succeeds. With two slots, load_budget waits in the queue at the start.',
    focus: 'extract_gl',
  },
  {
    id: 'flaky',
    title: 'Flaky source',
    summary: 'extract_gl fails once and succeeds on its retry. The run finishes late but green.',
    faults: { extract_gl: 'flaky' },
    focus: 'extract_gl',
  },
  {
    id: 'bad-data',
    title: 'Bad ledger data',
    summary: 'check_gl fails with no retries. Everything after it is upstream failed and alert_team fires. Set it back to healthy, then clear.',
    faults: { check_gl: 'broken' },
    focus: 'check_gl',
  },
  {
    id: 'month-end',
    title: 'Month end',
    summary: 'The branch follows close_pack and skips daily_flash. refresh_bi still runs because of its trigger rule.',
    monthEnd: true,
    focus: 'is_month_end',
  },
  {
    id: 'join-bug',
    title: 'Wrong join rule',
    summary: 'refresh_bi set to all_success. The skipped branch skips it too, and the run still reads as a success.',
    rules: { refresh_bi: 'all_success' },
    focus: 'refresh_bi',
  },
  {
    id: 'late-failure',
    title: 'Late failure',
    summary: 'refresh_bi fails twice. The run fails, but alert_team never fires because it only watches early tasks.',
    faults: { refresh_bi: 'broken' },
    focus: 'refresh_bi',
  },
]
