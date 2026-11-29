/**
 * Runs a Monte Carlo simulation off the main thread, in either engine, so
 * a long run never blocks the page. The Rust module is fetched and
 * compiled once, on the first request that needs it.
 */
import wasmUrl from '../wasm/montecarlo.wasm?url'
import { loadWasm, simulateTs, type EngineParams, type WasmEngine } from '../utils/monteCarlo'

export type Engine = 'rust' | 'ts'

export interface RunRequest {
  id: number
  engine: Engine
  params: EngineParams
  paths: number
  seed: number
}

export type RunResponse =
  | { id: number; engine: Engine; ok: true; ms: number; terminal: Float64Array; counts: Uint32Array }
  | { id: number; engine: Engine; ok: false; error: string }

let rust: Promise<WasmEngine> | null = null

const loadRust = () => {
  rust ??= fetch(wasmUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`Could not load the Rust engine (HTTP ${response.status}).`)
      return response.arrayBuffer()
    })
    .then(loadWasm)
  return rust
}

self.onmessage = async (event: MessageEvent<RunRequest>) => {
  const { id, engine, params, paths, seed } = event.data
  try {
    const run = engine === 'rust' ? await loadRust() : simulateTs
    const start = performance.now()
    const { terminal, counts } = run(params, paths, seed)
    const ms = performance.now() - start
    const response: RunResponse = { id, engine, ok: true, ms, terminal, counts }
    self.postMessage(response, { transfer: [terminal.buffer, counts.buffer] })
  } catch (error) {
    const response: RunResponse = { id, engine, ok: false, error: error instanceof Error ? error.message : String(error) }
    self.postMessage(response)
  }
}
