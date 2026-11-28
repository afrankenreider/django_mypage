import { useEffect, useState, type CSSProperties } from 'react'
import { boundsOf, facesOf, paintOrder, project, type Part } from './iso'
import { platformLayers, platformPartCount, type Layer, type LayerId } from './platformModel'
import { useMediaQuery } from '../../hooks/useMediaQuery'

const base = boundsOf(platformLayers, 10)
/** Extra drawing width to the right of the machine for the callout labels. */
const CALLOUT_ROOM = 118
const LEADER_RISE = 12
const LETTERS = ['A', 'B', 'C']
/** Paint from the chassis up, so each assembly covers the one below it. */
const paintLayers = [...platformLayers].reverse()

const shadow = [project(-4, -4, 0), project(206, -4, 0), project(206, 146, 0), project(-4, 146, 0)]
  .map(([px, py]) => `${px},${py + 3}`)
  .join(' ')

function Solid({ part }: { part: Part }) {
  const faces = facesOf(part)
  return (
    <g className={`fig-${part.tone}`}>
      <path className="fig-face fig-left" d={faces.left} />
      <path className="fig-face fig-right" d={faces.right} />
      <path className="fig-face fig-top" d={faces.top} />
      {part.marks.map((mark, index) => (
        <path key={index} className={`fig-${mark.kind}`} d={mark.d} />
      ))}
    </g>
  )
}

/** Where each layer's leader starts: the right corner of its largest part. */
function anchorOf(layer: Layer): [number, number] {
  const largest = layer.parts.reduce((a, b) => (b.w * b.d > a.w * a.d ? b : a))
  return project(largest.x + largest.w, largest.y, largest.z + largest.h)
}

/** One assembly, painted once. Its parts never change, so neither does this. */
const assemblies = paintLayers.map((layer) => ({
  layer,
  anchor: anchorOf(layer),
  art: paintOrder(layer.parts).map((part, index) => <Solid key={index} part={part} />),
}))

/**
 * Fig. 1: the platform drawn as a machine, on a drawing sheet. Three
 * assemblies stacked in one chassis, each a layer the team owns. It comes
 * apart once on load, and callouts follow each assembly up. The index on
 * the right picks a layer; the title block underneath records the drawing.
 */
export default function PlatformFigure() {
  const [apart, setApart] = useState(false)
  const [selected, setSelected] = useState<LayerId | null>(null)
  const [hovered, setHovered] = useState<LayerId | null>(null)
  const callouts = useMediaQuery('(min-width: 40rem)')
  const active = hovered ?? selected

  const view = { ...base, width: base.width + (callouts ? CALLOUT_ROOM : 0) }
  const labelX = base.x + base.width + 6
  const toggle = (id: LayerId) => setSelected((current) => (current === id ? null : id))

  // Runs after the first paint so the lift is a transition, not a jump.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setApart(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="frame-bleed">
      <div className="anatomy-sheet">
        <div className="anatomy-canvas">
          <div aria-hidden="true" className="sheet-grid absolute inset-0 -z-10" />
          <p className="annot">
            <span className="text-ink">Fig. 1</span> / Exploded view
          </p>

          <div className="relative mx-auto mt-4 max-w-[46rem]">
            <svg
              viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
              className="fig"
              role="img"
              aria-label="Isometric drawing of the platform as a machine in three stacked assemblies: an AI chat module on top, the application board in the middle, and the Azure infrastructure chassis at the base."
              data-active={active ?? undefined}
              style={{ '--apart': apart ? 1 : 0 } as CSSProperties}
            >
              <polygon className="fig-shadow" points={shadow} />
              {assemblies.map(({ layer, anchor, art }, order) => (
                <g
                  key={layer.id}
                  className="fig-asm"
                  data-on={active === layer.id ? '' : undefined}
                  style={{ '--layer': layer.color, '--lift': layer.lift, '--order': order } as CSSProperties}
                  onPointerEnter={() => setHovered(layer.id)}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => toggle(layer.id)}
                >
                  {art}
                  {callouts && (
                    <g className="fig-leader" style={{ opacity: apart ? 1 : 0 }}>
                      <path
                        d={`M${anchor[0]} ${anchor[1]}l${LEADER_RISE} ${-LEADER_RISE}H${labelX}`}
                        className="fig-lit-line"
                        style={{ strokeWidth: 0.6 }}
                      />
                      <circle cx={anchor[0]} cy={anchor[1]} r="1.6" className="fig-lit" />
                    </g>
                  )}
                </g>
              ))}
            </svg>

            {callouts &&
              assemblies.map(({ layer, anchor }, order) => {
                const y = anchor[1] - LEADER_RISE - (apart ? layer.lift : 0)
                const letter = LETTERS[platformLayers.indexOf(layer)]
                return (
                  <p
                    key={layer.id}
                    aria-hidden="true"
                    className="fig-callout"
                    style={
                      {
                        '--layer': layer.color,
                        '--order': order,
                        left: `${((labelX - view.x) / view.width) * 100}%`,
                        top: `${((y - view.y) / view.height) * 100}%`,
                        opacity: apart ? (active && active !== layer.id ? 0.4 : 1) : 0,
                      } as CSSProperties
                    }
                  >
                    <b>
                      {letter} / {layer.title}
                    </b>
                    <span>{layer.parts.length} parts</span>
                  </p>
                )
              })}
          </div>
        </div>

        <div className="anatomy-index">
          <div className="px-[var(--pad)] py-6 lg:px-6 lg:py-8">
            <h2 className="display-heading text-2xl">The platform my team owns</h2>
            <p className="apple-copy mt-3 text-[0.9375rem]">
              Drawn as one machine. Pick a layer to isolate it.
            </p>
          </div>

          <ul className="border-t hairline">
            {platformLayers.map((layer, index) => (
              <li key={layer.id} style={{ '--layer': layer.color } as CSSProperties}>
                <button
                  type="button"
                  className="layer-key"
                  aria-pressed={selected === layer.id}
                  onClick={() => toggle(layer.id)}
                  onPointerEnter={() => setHovered(layer.id)}
                  onPointerLeave={() => setHovered(null)}
                >
                  <span aria-hidden="true" className="layer-key-letter">
                    {LETTERS[index]}
                  </span>
                  <span className="font-medium text-ink">{layer.title}</span>
                  <span className="annot">{layer.parts.length} parts</span>
                  <span className="col-start-2 col-end-4 text-sm leading-relaxed">{layer.description}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-auto flex items-center justify-between gap-4 px-[var(--pad)] py-4 lg:px-6">
            <span className="annot">
              {apart ? 'Exploded' : 'Assembled'}
            </span>
            <button type="button" className="ghost-link" onClick={() => setApart((value) => !value)}>
              {apart ? 'Put it together' : 'Take it apart'}
            </button>
          </div>
        </div>
      </div>

      <dl className="title-block">
        <div>
          <dt>Drawing</dt>
          <dd>Finance analytics platform</dd>
        </div>
        <div>
          <dt>Layers</dt>
          <dd>{platformLayers.length}</dd>
        </div>
        <div>
          <dt>Parts</dt>
          <dd>{platformPartCount}</dd>
        </div>
        <div>
          <dt>Projection</dt>
          <dd>Isometric</dd>
        </div>
        <div>
          <dt>Scale</dt>
          <dd>Not to scale</dd>
        </div>
        <div>
          <dt>Drawn by</dt>
          <dd>A. Frankenreider</dd>
        </div>
      </dl>
    </div>
  )
}
