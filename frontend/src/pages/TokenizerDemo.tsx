import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import MenuBookIcon from '@mui/icons-material/MenuBook'
import PauseIcon from '@mui/icons-material/Pause'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import TextFieldsIcon from '@mui/icons-material/TextFields'
import DemoHeader from '../components/DemoHeader'
import DemoTabs from '../components/DemoTabs'
import Segmented from '../components/Segmented'
import TokenCurve from '../components/tokenizer/TokenCurve'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { roles } from '../data/career'
import { demos } from '../data/demos'
import { selectedWork } from '../data/profile'
import { buildLayers, pipeline, requestTrace } from '../data/siteBuild'
import { BYTES, isPartial, tokenLabel, vocabulary, type Merge } from '../utils/tokenizer'
import type { TokenizerRequest, TokenizerResponse } from '../workers/tokenizerWorker'
import speechesUrl from '../assets/corpus/sotu-2009-2021.txt?url'

type SectionId = 'tokenizer' | 'how'

const sections: { id: SectionId; label: string; icon: typeof TextFieldsIcon }[] = [
  { id: 'tokenizer', label: 'Tokenizer', icon: TextFieldsIcon },
  { id: 'how', label: 'How it works', icon: MenuBookIcon },
]

const MAX_MERGES = 8000
const MAX_TRAINING_CHARS = 100_000
const MAX_SAMPLE_CHARS = 4000
const CURVE_POINTS = 60

/** The site's own copy, gathered from the data files the pages render. */
const siteText = [
  ...demos.map((demo) => `${demo.title}. ${demo.description}`),
  ...roles.map((role) => `${role.title}, ${role.company}. ${role.summary}`),
  ...selectedWork.map((work) => `${work.title}. ${work.text}`),
  ...buildLayers.flatMap((layer) => [layer.summary, layer.drawn]),
  ...requestTrace.map((step) => `${step.title}. ${step.detail}`),
  ...pipeline.map((step) => `${step.title}. ${step.detail}`),
].join('\n\n')

const defaultSample =
  'In my current position at Caterpillar, I lead a team of architects and software engineers building an enterprise analytics platform for global finance.\n' +
  'Words it has not seen, like Zürich, naïve, or 東京, fall back to smaller pieces. So do numbers like 2026 and 3.14.'

type Source = 'speeches' | 'site' | 'own'

/** A request without its id; distributes over the union of request kinds. */
type Unsent<T> = T extends unknown ? Omit<T, 'id'> : never

/** One worker for training and encoding; responses resolve by request id. */
function useTokenizerWorker() {
  const worker = useRef<Worker | null>(null)
  const pending = useRef(new Map<number, (response: TokenizerResponse) => void>())
  const nextId = useRef(1)

  useEffect(() => {
    const created = new Worker(new URL('../workers/tokenizerWorker.ts', import.meta.url), { type: 'module' })
    created.onmessage = (event: MessageEvent<TokenizerResponse>) => {
      const resolve = pending.current.get(event.data.id)
      pending.current.delete(event.data.id)
      resolve?.(event.data)
    }
    worker.current = created
    return () => created.terminate()
  }, [])

  return useCallback(
    (request: Unsent<TokenizerRequest>) =>
      new Promise<TokenizerResponse>((resolve) => {
        const id = nextId.current
        nextId.current += 1
        pending.current.set(id, resolve)
        worker.current?.postMessage({ ...request, id } as TokenizerRequest)
      }),
    [],
  )
}

function Chip({ bytes, id, alt }: { bytes: Uint8Array; id: number; alt?: boolean }) {
  return (
    <span
      className="tk-chip"
      data-alt={alt ? '' : undefined}
      data-partial={isPartial(bytes) ? '' : undefined}
      data-merged={id >= BYTES ? '' : undefined}
      title={`Token ${id}${id >= BYTES ? `, merge ${id - BYTES + 1}` : ', a single byte'}, ${bytes.length} ${bytes.length === 1 ? 'byte' : 'bytes'}`}
    >
      {tokenLabel(bytes)}
    </span>
  )
}

export default function TokenizerDemo() {
  const [section, setSection] = useState<SectionId>('tokenizer')
  const [source, setSource] = useState<Source>('speeches')
  const [speeches, setSpeeches] = useState<string | null>(null)
  const [ownText, setOwnText] = useState('')
  const [sample, setSample] = useState(defaultSample)
  const [merges, setMerges] = useState<Merge[]>([])
  const [trainMs, setTrainMs] = useState<number | null>(null)
  // The text the current merges were learned from, so the status never
  // pairs one text's length with another text's merges.
  const [trainedOn, setTrainedOn] = useState<string | null>(null)
  const [training, setTraining] = useState(false)
  const [use, setUse] = useState(0)
  // Token ids together with the merges they were encoded with, so they are
  // always drawn with a vocabulary that has every id in them.
  const [encoded, setEncoded] = useState<{ ids: Uint32Array; merges: Merge[]; use: number }>({ ids: new Uint32Array(), merges: [], use: 0 })
  const [curve, setCurve] = useState<{ points: number[]; counts: number[] } | null>(null)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = useTokenizerWorker()
  const latest = useRef({ train: 0, encode: 0, curve: 0 })
  const wide = useMediaQuery('(min-width: 40rem)')

  // The speeches are about 485 KB, so they load only when chosen.
  useEffect(() => {
    if (source !== 'speeches' || speeches !== null) return
    fetch(speechesUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load the training text (HTTP ${response.status}).`)
        return response.text()
      })
      .then(setSpeeches)
      .catch((reason: Error) => setError(reason.message))
  }, [source, speeches])

  const corpus =
    source === 'speeches' ? (speeches ?? '') : source === 'site' ? siteText : ownText.slice(0, MAX_TRAINING_CHARS)
  const truncated = source === 'own' && ownText.length > MAX_TRAINING_CHARS
  const waitingForText = source === 'speeches' && speeches === null
  const sampleText = sample.slice(0, MAX_SAMPLE_CHARS)

  // Train whenever the training text changes (after a pause in typing).
  useEffect(() => {
    if (waitingForText) return
    const ticket = ++latest.current.train
    const timer = window.setTimeout(async () => {
      setTraining(true)
      const response = await request({ kind: 'train', text: corpus, maxMerges: MAX_MERGES })
      if (ticket !== latest.current.train) return
      setTraining(false)
      if (!response.ok) return setError(response.error)
      if (response.kind !== 'train') return
      setError(null)
      setMerges(response.merges)
      setTrainMs(response.ms)
      setTrainedOn(corpus)
      setUse(response.merges.length)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [corpus, waitingForText, request])

  // The sample's token count across vocabulary sizes, for the curve.
  useEffect(() => {
    if (merges.length === 0) return setCurve(null)
    const step = Math.max(1, Math.ceil(merges.length / CURVE_POINTS))
    const points: number[] = []
    for (let n = 0; n < merges.length; n += step) points.push(n)
    points.push(merges.length)
    const ticket = ++latest.current.curve
    request({ kind: 'curve', text: sampleText, merges, points }).then((response) => {
      if (ticket === latest.current.curve && response.ok && response.kind === 'curve') setCurve({ points, counts: response.counts })
    })
  }, [merges, sampleText, request])

  // The sample's tokens at the chosen vocabulary size.
  useEffect(() => {
    const ticket = ++latest.current.encode
    request({ kind: 'encode', text: sampleText, merges, use }).then((response) => {
      if (ticket === latest.current.encode && response.ok && response.kind === 'encode') setEncoded({ ids: response.ids, merges, use })
    })
  }, [merges, sampleText, use, request])

  // Play: grow the vocabulary a little at a time.
  useEffect(() => {
    if (!playing) return
    if (use >= merges.length) {
      setPlaying(false)
      return
    }
    const step = Math.max(1, Math.round(merges.length / 150))
    const timer = window.setTimeout(() => setUse((value) => Math.min(merges.length, value + step)), 40)
    return () => window.clearTimeout(timer)
  }, [playing, use, merges.length])

  const vocab = useMemo(() => vocabulary(merges, use), [merges, use])
  const encodedVocab = useMemo(() => vocabulary(encoded.merges, encoded.use), [encoded])
  const ids = encoded.ids
  const sampleBytes = useMemo(() => new TextEncoder().encode(sampleText).length, [sampleText])
  const recent = merges.slice(Math.max(0, use - 12), use).map((merge, index, list) => ({
    ...merge,
    rank: use - list.length + index,
  }))

  return (
    <section className="apple-page pb-24 pt-14">
      <div className="apple-section">
        <DemoHeader
          kind="tokenizer"
          lede="Train a byte-level BPE tokenizer, the kind language models use, on half a megabyte of text and watch it learn thousands of merges. The trainer and encoder are written in Rust and compiled to WebAssembly."
        />

        <DemoTabs sections={sections} active={section} onChange={setSection} />

        {section === 'tokenizer' && (
          <div className="space-y-6">
            <section className="plate" aria-labelledby="training-title">
              <div className="plate-row border-b hairline dag-controls">
                <span id="training-title">
                  <strong>Training text</strong>
                </span>
                <Segmented
                  label="Train on"
                  values={['speeches', 'site', 'own'] as Source[]}
                  value={source}
                  name={(value) => (value === 'speeches' ? 'State of the Union' : value === 'site' ? "This site's text" : 'Your text')}
                  onChange={setSource}
                />
              </div>
              {source === 'speeches' && (
                <p className="plate-row border-b hairline">
                  The thirteen State of the Union addresses from 2009 to 2021, about 485 KB. They are works of the US government and in the public domain; the text comes from the stdlib-js dataset.
                </p>
              )}
              {source === 'own' && (
                <div className="p-4 sm:p-5">
                  <label className="annot" htmlFor="tk-own">
                    Paste anything, up to {MAX_TRAINING_CHARS.toLocaleString('en-US')} characters
                  </label>
                  <textarea
                    id="tk-own"
                    className="tk-textarea mt-2"
                    rows={6}
                    value={ownText}
                    onChange={(event) => setOwnText(event.target.value)}
                  />
                  {truncated && <p className="mt-2 text-sm text-negative">Only the first {MAX_TRAINING_CHARS.toLocaleString('en-US')} characters are used.</p>}
                </div>
              )}
              <p className="plate-row border-t hairline" aria-live="polite">
                {training || waitingForText || trainedOn !== corpus
                  ? waitingForText
                    ? 'Loading the training text'
                    : 'Training'
                  : error
                    ? error
                    : `${corpus.length.toLocaleString('en-US')} characters / ${merges.length.toLocaleString('en-US')} merges learned${merges.length < MAX_MERGES ? ', stopping when no pair repeats' : ''}${trainMs !== null ? ` / ${trainMs < 1 ? 'under 1' : Math.round(trainMs)} ms in Rust` : ''}`}
              </p>
            </section>

            <section className="plate" aria-labelledby="vocab-title">
              <div className="plate-row border-b hairline dag-controls">
                <span id="vocab-title">
                  <strong>Vocabulary</strong> / {BYTES} bytes plus {use.toLocaleString('en-US')} merges
                </span>
                <button
                  type="button"
                  className="fig-toggle inline-flex items-center gap-1.5"
                  disabled={merges.length === 0}
                  onClick={() => {
                    if (!playing && use >= merges.length) setUse(0)
                    setPlaying((value) => !value)
                  }}
                >
                  {playing ? <PauseIcon aria-hidden="true" sx={{ fontSize: 16 }} /> : <PlayArrowIcon aria-hidden="true" sx={{ fontSize: 16 }} />}
                  {playing ? 'Pause' : 'Watch it learn'}
                </button>
                <label className="order-last flex w-full items-center gap-3 sm:order-none sm:w-auto sm:flex-1">
                  <span className="shrink-0">Merges</span>
                  <input
                    type="range"
                    min={0}
                    max={merges.length}
                    value={use}
                    onChange={(event) => {
                      setPlaying(false)
                      setUse(Number(event.target.value))
                    }}
                    className="min-w-0 flex-1"
                  />
                  <span className="w-12 text-right tabular-nums text-ink">{use}</span>
                </label>
              </div>
              <dl className="boost-stats">
                <div>
                  <dt>Vocabulary size</dt>
                  <dd>{(BYTES + use).toLocaleString('en-US')}</dd>
                </div>
                <div>
                  <dt>Sample tokens</dt>
                  <dd>{ids.length.toLocaleString('en-US')}</dd>
                </div>
                <div>
                  <dt>Sample bytes</dt>
                  <dd>{sampleBytes.toLocaleString('en-US')}</dd>
                </div>
                <div>
                  <dt>Bytes per token</dt>
                  <dd>{ids.length ? (sampleBytes / ids.length).toFixed(2) : '0'}</dd>
                </div>
              </dl>
            </section>

            <section className="plate" aria-labelledby="sample-title">
              <div className="plate-row border-b hairline">
                <span id="sample-title">
                  <strong>Sample</strong> / Edit the text to see how it splits. Pieces of a character show as hex bytes.
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <label className="visually-hidden" htmlFor="tk-sample">
                  Text to tokenize
                </label>
                <textarea id="tk-sample" className="tk-textarea" rows={3} value={sample} maxLength={MAX_SAMPLE_CHARS} onChange={(event) => setSample(event.target.value)} />
                <p className="visually-hidden">
                  The sample splits into {ids.length} tokens with {use} merges.
                </p>
                <div className="tk-tokens mt-4" aria-hidden="true">
                  {Array.from(ids, (id, index) => {
                    const bytes = encodedVocab[id]
                    return (
                      <span key={index} className="contents">
                        <Chip bytes={bytes} id={id} alt={index % 2 === 1} />
                        {bytes.includes(10) && <span className="basis-full" />}
                      </span>
                    )
                  })}
                </div>
              </div>
              <div className="plate-row border-t hairline dag-legend">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="tk-key" data-kind="merged" /> Learned token
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="tk-key" data-kind="byte" /> Single byte
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="tk-key" data-kind="partial" /> Part of a character
                </span>
                <span>· is a space, ↵ a line break</span>
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-12">
              <figure className="plate lg:col-span-7">
                <figcaption className="plate-row border-b hairline">
                  <span>
                    <strong>Tokens for the sample</strong> / By merges learned. Click or drag to pick.
                  </span>
                </figcaption>
                <div className="px-2 pt-4 sm:px-4">
                  {curve ? (
                    <TokenCurve points={curve.points} counts={curve.counts} current={use} onPick={(n) => { setPlaying(false); setUse(n) }} height={wide ? 240 : 200} />
                  ) : (
                    <p className="apple-copy p-4">Training</p>
                  )}
                </div>
              </figure>

              <section className="plate lg:col-span-5" aria-labelledby="merges-title">
                <div className="plate-row border-b hairline">
                  <span id="merges-title">
                    <strong>Latest merges</strong> / Up to merge {use}
                  </span>
                </div>
                {recent.length === 0 ? (
                  <p className="apple-copy p-4 sm:p-5">No merges yet: every byte is its own token.</p>
                ) : (
                  <ol className="tk-merges">
                    {[...recent].reverse().map((merge) => (
                      <li key={merge.rank}>
                        <span className="annot tabular-nums">{merge.rank + 1}</span>
                        <span className="flex min-w-0 flex-wrap items-center gap-1">
                          <Chip bytes={vocab[merge.left]} id={merge.left} />
                          <span className="text-muted" aria-hidden="true">+</span>
                          <Chip bytes={vocab[merge.right]} id={merge.right} />
                          <span className="text-muted" aria-hidden="true">=</span>
                          <Chip bytes={vocab[BYTES + merge.rank]} id={BYTES + merge.rank} />
                        </span>
                        <span className="annot tabular-nums">{merge.count}x</span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </div>
        )}

        {section === 'how' && <HowItWorks />}
      </div>
    </section>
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
      <Ledger title="Start from bytes">
        <p>
          The vocabulary starts as the 256 possible byte values, so any text can be encoded, in any language, with no unknown tokens. An ASCII letter is one byte. An accented letter is two, and most Chinese and Japanese characters are three, so before training they cost two or three tokens each.
        </p>
      </Ledger>
      <Ledger title="Split before merging">
        <p>
          Text is first cut into chunks so merges never cross a word boundary: a run of letters, a run of digits, or a run of other symbols, each taking one leading space with it, or a run of whitespace. That is why so many learned tokens start with a space. It is a simplified version of GPT-2&apos;s split, without its special handling of contractions.
        </p>
      </Ledger>
      <Ledger title="Training">
        <p>
          Count every adjacent pair of tokens across the training text, merge the most frequent pair into a new token, and repeat. Ties go to the pair with the smallest token ids, so the same text always gives the same merges. Training stops after {MAX_MERGES.toLocaleString('en-US')} merges or when no pair occurs twice.
        </p>
        <p>
          Recounting every pair after every merge is simple but slow on half a megabyte. The Rust trainer keeps running pair counts instead, notes which words contain each pair, and after a merge revisits only those words; a priority queue picks the next pair. On the speeches it learns all 7,632 merges in about 40 milliseconds natively, against about 1.9 seconds for the plain recount, and the two give exactly the same merges.
        </p>
      </Ledger>
      <Ledger title="Training text">
        <p>
          The default is the State of the Union addresses from 2009 to 2021: about 485,000 characters of public-domain English, enough for a vocabulary of nearly 8,000 tokens. Encoded with that vocabulary, the speeches average about 4.7 bytes per token, close to what production tokenizers get on English. The site&apos;s own copy is under 7,000 characters, so it learns only a few hundred merges.
        </p>
      </Ledger>
      <Ledger title="Encoding">
        <p>
          To encode new text, split it the same way, start from bytes, and keep applying the earliest-learned merge that fits until none does. Words the training text used often become a single token. Rare words, names, and numbers fall back to smaller pieces.
        </p>
      </Ledger>
      <Ledger title="Checked against Python">
        <p>
          The Rust crate was checked against a separate Python implementation of the same algorithm. Trained on the same 23,000 characters, both learned the same 1,471 merges with the same counts, and encoded text identically at every vocabulary size tested. The faster trainer is checked against the plain recount in the crate&apos;s tests.
        </p>
      </Ledger>
      <Ledger title="Next to production tokenizers">
        <p>
          Production tokenizers work the same way at a much larger scale: vocabularies of 50,000 to 200,000 tokens, trained on gigabytes of text, with a regular-expression split and special tokens for things like the end of a message. Context limits and API pricing are counted in these tokens, so the same idea in a different language or with lots of numbers can cost noticeably more.
        </p>
      </Ledger>
    </div>
  )
}
