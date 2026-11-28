import type { Fault, TaskRun, TaskSpec, TaskState, TriggerRule } from '../../utils/dagScheduler'

/** State colors map the same way on the graph, the timeline, the legend, and the log. */
export const stateColor: Record<TaskState | 'run', string> = {
  none: 'var(--control-border)',
  queued: 'var(--data-blue)',
  running: 'var(--signal)',
  up_for_retry: 'var(--accent)',
  success: 'var(--data-teal)',
  failed: 'var(--negative)',
  upstream_failed: 'var(--negative)',
  skipped: 'var(--control-border)',
  run: 'var(--text-primary)',
}

export const stateName: Record<TaskState, string> = {
  none: 'Waiting',
  queued: 'Queued',
  running: 'Running',
  up_for_retry: 'Up for retry',
  success: 'Success',
  failed: 'Failed',
  upstream_failed: 'Upstream failed',
  skipped: 'Skipped',
}

export const stateMeaning: Record<TaskState, string> = {
  none: 'Its trigger rule is not satisfied yet.',
  queued: 'Ready to run, waiting for a free slot.',
  running: 'An attempt is in progress.',
  up_for_retry: 'An attempt failed and a retry is scheduled.',
  success: 'The last attempt succeeded.',
  failed: 'The last attempt failed and no retries are left.',
  upstream_failed: 'A parent failed, so this task will not run.',
  skipped: 'A branch went the other way, or the trigger rule can no longer be met.',
}

export const ruleMeaning: Record<TriggerRule, string> = {
  all_success: 'Runs when every parent succeeded. A failed parent makes it upstream failed, and a skipped parent skips it.',
  all_done: 'Runs once every parent has finished, whatever the outcome.',
  one_failed: 'Runs as soon as one parent fails, without waiting for the rest. Skipped if every parent finishes without failing.',
  none_failed_min_one_success:
    'Runs when no parent failed and at least one succeeded, so a skipped branch is fine. A failed parent makes it upstream failed.',
}

export const faultName: Record<Fault, string> = {
  healthy: 'Healthy',
  flaky: 'Fails once',
  broken: 'Always fails',
}

/** The short status line under a task's name. */
export function stateLine(spec: TaskSpec, task: TaskRun, tick: number): string {
  switch (task.state) {
    case 'none':
      return task.attempt > 0 ? 'retry next' : spec.upstream.length === 0 ? 'starting' : 'waiting'
    case 'running':
      return `running ${spec.duration - task.remaining}/${spec.duration} min`
    case 'up_for_retry':
      return `retry in ${Math.max(0, (task.retryAt ?? tick) - tick)} min`
    case 'upstream_failed':
      return 'upstream failed'
    default:
      return task.attempt > 1 ? `${task.state}, try ${task.attempt}` : task.state
  }
}
