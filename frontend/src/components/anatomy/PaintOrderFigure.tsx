import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import PauseIcon from '@mui/icons-material/Pause'
import { boundsOf, facesOf, paintOrder } from './iso'
import { Solid } from './ExplodedFigure'
import { machineLayers } from './machineModel'
import { figures } from '../../data/figures'

const STEP_MS = 420

const display = machineLayers[0]
const ordered = paintOrder(display.parts)
const view = boundsOf([{ parts: display.parts, lift: 0 }], 8)

/**
 * The painter's order figure. The display module from Fig. 1, painted one
 * part at a time in the order paintOrder returns. Parts not yet painted
 * show as an outline of their top face; the newest part is outlined in
 * the accent.
 */
export default function PaintOrderFigure() {
  const [step, setStep] = useState(ordered.length)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    if (step >= ordered.length) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setStep((current) => current + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, step])

  const ghosts = useMemo(() => ordered.map((part) => facesOf(part).top), [])
  const newest = step > 0 ? ordered[step - 1] : null

  const play = () => {
    if (playing) {
      setPlaying(false)
      return
    }
    if (step >= ordered.length) setStep(0)
    setPlaying(true)
  }

  return (
    <figure className="plate">
      <figcaption className="plate-row border-b hairline">
        <span>
          <strong>Fig. {figures.paintOrder}</strong> / Painter's order, {display.title.toLowerCase()} from Fig. 1
        </span>
        <span>
          Part {step} of {ordered.length}
        </span>
      </figcaption>

      <div className="relative isolate bg-well px-6 py-8 sm:px-10">
        <span aria-hidden="true" className="sheet-grid absolute inset-0 -z-10" />
        <svg
          viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
          className="fig mx-auto max-w-[30rem]"
          role="img"
          aria-label={`The display module drawn up to part ${step} of ${ordered.length}, back to front.`}
          style={{ '--layer': display.color } as CSSProperties}
        >
          {ordered.slice(0, step).map((part, index) => (
            <Solid key={index} part={part} />
          ))}
          {ghosts.slice(step).map((d, index) => (
            <path key={index} d={d} className="paint-ghost" />
          ))}
          {newest && <path d={facesOf(newest).top} className="paint-newest" />}
        </svg>
      </div>

      <div className="plate-row border-t hairline">
        <button type="button" className="fig-toggle inline-flex items-center gap-1.5" onClick={play}>
          {playing ? (
            <PauseIcon aria-hidden="true" sx={{ fontSize: 16 }} />
          ) : (
            <PlayArrowIcon aria-hidden="true" sx={{ fontSize: 16 }} />
          )}
          {playing ? 'Pause' : 'Paint it'}
        </button>
        <label className="order-last flex w-full items-center gap-3 sm:order-none sm:w-auto sm:max-w-[18rem] sm:flex-1">
          <span className="shrink-0">Step</span>
          <input
            type="range"
            min={0}
            max={ordered.length}
            value={step}
            onChange={(event) => {
              setPlaying(false)
              setStep(Number(event.target.value))
            }}
            className="min-w-0 flex-1"
          />
        </label>
        <span className="tabular-nums">
          {newest
            ? `${newest.shape} at ${newest.x}, ${newest.y}, ${newest.z}`
            : 'Nothing painted yet'}
        </span>
      </div>
    </figure>
  )
}
