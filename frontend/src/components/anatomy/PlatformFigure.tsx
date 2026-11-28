import { useEffect, useState, type CSSProperties } from 'react'
import { boundsOf, facesOf, paintOrder, project, type Part } from './iso'
import { platformLayers, platformPartCount, type Layer, type LayerId } from './platformModel'

interface PlatformFigureProps {
  /** The layer picked out in the legend, if any. */
  selected: LayerId | null
  onSelect: (id: LayerId | null) => void
}

const view = boundsOf(platformLayers, 10)
/** Paint from the chassis up, so each assembly covers the one below it. */
const paintLayers = [...platformLayers].reverse()

const shadow = [
  project(-4, -4, 0),
  project(206, -4, 0),
  project(206, 146, 0),
  project(-4, 146, 0),
]
  .map(([x, y]) => `${x},${y + 3}`)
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

/** One assembly, painted once. Its parts never change, so neither does this. */
const assemblies: { layer: Layer; art: JSX.Element[] }[] = paintLayers.map((layer) => ({
  layer,
  art: paintOrder(layer.parts).map((part, index) => <Solid key={index} part={part} />),
}))

/**
 * Fig. 1: the platform drawn as a machine. Three assemblies stacked in one
 * chassis, each a layer the team owns. It starts assembled and comes apart
 * once on load; the button puts it back together.
 */
export default function PlatformFigure({ selected, onSelect }: PlatformFigureProps) {
  const [apart, setApart] = useState(false)
  const [hovered, setHovered] = useState<LayerId | null>(null)
  const active = hovered ?? selected
  const activeLayer = platformLayers.find((layer) => layer.id === active)

  // Runs after the first paint so the lift is a transition, not a jump.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setApart(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="plate">
      <div aria-hidden="true" className="sheet-grid absolute inset-0 -z-10" />
      <div className="plate-row">
        <span>Fig. 1</span>
        <strong>The platform my team owns</strong>
      </div>

      <svg
        viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
        className="fig px-2 sm:px-6"
        role="img"
        aria-label="Isometric drawing of the platform as a machine in three stacked assemblies: an AI chat module on top, the application board in the middle, and the Azure infrastructure chassis at the base."
        data-active={active ?? undefined}
        style={{ '--apart': apart ? 1 : 0 } as CSSProperties}
      >
        <polygon className="fig-shadow" points={shadow} />
        {assemblies.map(({ layer, art }, order) => (
          <g
            key={layer.id}
            className="fig-asm"
            data-on={active === layer.id ? '' : undefined}
            style={{ '--layer': layer.color, '--lift': layer.lift, '--order': order } as CSSProperties}
            onPointerEnter={() => setHovered(layer.id)}
            onPointerLeave={() => setHovered(null)}
            onClick={() => onSelect(selected === layer.id ? null : layer.id)}
          >
            {art}
          </g>
        ))}
      </svg>

      <div className="plate-row">
        <span>
          <strong>{activeLayer ? activeLayer.parts.length : platformPartCount} parts</strong>
          {' / '}
          {activeLayer ? activeLayer.title : `${platformLayers.length} layers`}
        </span>
        <button
          type="button"
          className="text-link font-[inherit] text-[length:inherit]"
          onClick={() => setApart((value) => !value)}
        >
          {apart ? 'Put it together' : 'Take it apart'}
        </button>
      </div>
    </div>
  )
}
