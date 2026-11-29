/**
 * The browser side of the Rust BPE tokenizer (frontend/rust/tokenizer).
 * Text goes into the module's memory as UTF-8 and token ids come back out.
 */

export const BYTES = 256

export interface Merge {
  left: number
  right: number
  /** Occurrences of the pair in the training text when it was merged. */
  count: number
}

export interface Tokenizer {
  /** Learn up to `maxMerges` merges, most frequent pair first. */
  train: (text: string, maxMerges: number) => Merge[]
  /** Encode with the first `use` merges. */
  encode: (text: string, merges: Merge[], use: number) => Uint32Array
}

interface TokenizerExports {
  memory: WebAssembly.Memory
  tk_alloc_u8: (len: number) => number
  tk_alloc_u32: (len: number) => number
  tk_free_u8: (pointer: number, len: number) => void
  tk_free_u32: (pointer: number, len: number) => void
  tk_train: (text: number, textLen: number, maxMerges: number, out: number) => number
  tk_encode: (text: number, textLen: number, merges: number, mergeCount: number, out: number) => number
}

const INVALID = 0xffffffff

export async function loadTokenizer(bytes: ArrayBuffer): Promise<Tokenizer> {
  const { instance } = await WebAssembly.instantiate(bytes, {})
  const api = instance.exports as unknown as TokenizerExports
  const encoder = new TextEncoder()

  /** Copy UTF-8 text into module memory; the caller frees it. */
  const place = (text: string): [number, number] => {
    const utf8 = encoder.encode(text)
    // Allocate at least one byte so the pointer is valid for empty text.
    const pointer = api.tk_alloc_u8(Math.max(1, utf8.length))
    new Uint8Array(api.memory.buffer, pointer, utf8.length).set(utf8)
    return [pointer, utf8.length]
  }

  return {
    train(text, maxMerges) {
      const [textPointer, textLen] = place(text)
      const outLen = Math.max(1, 3 * maxMerges)
      const out = api.tk_alloc_u32(outLen)
      try {
        const made = api.tk_train(textPointer, textLen, maxMerges, out)
        if (made === INVALID) throw new Error('The tokenizer could not read that text.')
        const flat = new Uint32Array(api.memory.buffer, out, 3 * made)
        return Array.from({ length: made }, (_, i) => ({ left: flat[3 * i], right: flat[3 * i + 1], count: flat[3 * i + 2] }))
      } finally {
        api.tk_free_u8(textPointer, Math.max(1, textLen))
        api.tk_free_u32(out, outLen)
      }
    },

    encode(text, merges, use) {
      const count = Math.min(use, merges.length)
      const [textPointer, textLen] = place(text)
      const mergeLen = Math.max(1, 2 * count)
      const mergePointer = api.tk_alloc_u32(mergeLen)
      const outLen = Math.max(1, textLen)
      const out = api.tk_alloc_u32(outLen)
      try {
        const flat = new Uint32Array(api.memory.buffer, mergePointer, 2 * count)
        for (let i = 0; i < count; i += 1) {
          flat[2 * i] = merges[i].left
          flat[2 * i + 1] = merges[i].right
        }
        const made = api.tk_encode(textPointer, textLen, mergePointer, count, out)
        if (made === INVALID) throw new Error('The tokenizer could not read that text.')
        return new Uint32Array(api.memory.buffer, out, made).slice()
      } finally {
        api.tk_free_u8(textPointer, Math.max(1, textLen))
        api.tk_free_u32(mergePointer, mergeLen)
        api.tk_free_u32(out, outLen)
      }
    },
  }
}

/** The bytes behind every token id, for the first `use` merges. */
export function vocabulary(merges: Merge[], use: number): Uint8Array[] {
  const vocab: Uint8Array[] = Array.from({ length: BYTES }, (_, byte) => Uint8Array.of(byte))
  for (let i = 0; i < Math.min(use, merges.length); i += 1) {
    const left = vocab[merges[i].left]
    const right = vocab[merges[i].right]
    const joined = new Uint8Array(left.length + right.length)
    joined.set(left)
    joined.set(right, left.length)
    vocab.push(joined)
  }
  return vocab
}

const strict = new TextDecoder('utf-8', { fatal: true })

/**
 * A token as readable text: a space shows as a middle dot, a newline as a
 * return arrow, a tab as an arrow, and bytes that are only part of a
 * character as hex in angle brackets.
 */
export function tokenLabel(bytes: Uint8Array): string {
  let text: string
  try {
    text = strict.decode(bytes)
  } catch {
    return `<${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(' ')}>`
  }
  return text.replace(/ /g, '·').replace(/\n/g, '↵').replace(/\t/g, '→').replace(/\r/g, '␍')
}

/** True when the token is a piece of a multi-byte character, not whole characters. */
export function isPartial(bytes: Uint8Array): boolean {
  try {
    strict.decode(bytes)
    return false
  } catch {
    return true
  }
}
