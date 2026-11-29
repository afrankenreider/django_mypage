/**
 * Runs the Rust tokenizer off the main thread. Training on a long pasted
 * text can take a moment; encoding is fast but shares the same module.
 */
import wasmUrl from '../wasm/tokenizer.wasm?url'
import { loadTokenizer, type Merge, type Tokenizer } from '../utils/tokenizer'

export type TokenizerRequest =
  | { id: number; kind: 'train'; text: string; maxMerges: number }
  | { id: number; kind: 'encode'; text: string; merges: Merge[]; use: number }
  | { id: number; kind: 'curve'; text: string; merges: Merge[]; points: number[] }

export type TokenizerResponse =
  | { id: number; ok: true; kind: 'train'; merges: Merge[]; ms: number }
  | { id: number; ok: true; kind: 'encode'; ids: Uint32Array }
  | { id: number; ok: true; kind: 'curve'; counts: number[] }
  | { id: number; ok: false; error: string }

let tokenizer: Promise<Tokenizer> | null = null

const load = () => {
  tokenizer ??= fetch(wasmUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`Could not load the tokenizer (HTTP ${response.status}).`)
      return response.arrayBuffer()
    })
    .then(loadTokenizer)
  return tokenizer
}

self.onmessage = async (event: MessageEvent<TokenizerRequest>) => {
  const request = event.data
  try {
    const tk = await load()
    if (request.kind === 'train') {
      const start = performance.now()
      const merges = tk.train(request.text, request.maxMerges)
      self.postMessage({ id: request.id, ok: true, kind: 'train', merges, ms: performance.now() - start } satisfies TokenizerResponse)
    } else if (request.kind === 'encode') {
      const ids = tk.encode(request.text, request.merges, request.use)
      self.postMessage({ id: request.id, ok: true, kind: 'encode', ids } satisfies TokenizerResponse, { transfer: [ids.buffer] })
    } else {
      const counts = request.points.map((use) => tk.encode(request.text, request.merges, use).length)
      self.postMessage({ id: request.id, ok: true, kind: 'curve', counts } satisfies TokenizerResponse)
    }
  } catch (error) {
    self.postMessage({ id: request.id, ok: false, error: error instanceof Error ? error.message : String(error) } satisfies TokenizerResponse)
  }
}
