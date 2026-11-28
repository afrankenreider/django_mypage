import type { CSSProperties } from 'react'
import { figures } from '../data/figures'
import { buildLayers, requestTrace, type LayerKey } from '../data/siteBuild'

const laneIndex: Record<LayerKey, number> = { browser: 0, django: 1, platform: 2 }
const layerOf = Object.fromEntries(buildLayers.map((layer) => [layer.id, layer])) as Record<
  LayerKey,
  (typeof buildLayers)[number]
>

/** Percent offset of a lane's center inside the three-lane track. */
const laneCenter = (lane: number) => `${(lane * 2 + 1) * (100 / 6)}%`

/**
 * The request trace figure: a page load as a path through the three layers. Each step is a
 * row; the track on the left drops a dot in the lane that handles it, and
 * one stepped line joins the dots in order. The track is decorative, and
 * every row names its layer in text.
 */
export default function RequestTrace() {
  return (
    <figure>
      <figcaption className="annot flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <span>
          <span className="text-ink">Fig. {figures.trace}</span> / One page load, {requestTrace.length} steps
        </span>
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {buildLayers.map((layer) => (
            <span key={layer.id} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="trace-key" style={{ '--lane-color': layer.color } as CSSProperties} />
              {layer.title}
            </span>
          ))}
        </span>
      </figcaption>

      <ol className="trace mt-6">
        {requestTrace.map((step, index) => {
          const lane = laneIndex[step.lane]
          const previous = index > 0 ? laneIndex[requestTrace[index - 1].lane] : null
          const last = index === requestTrace.length - 1
          return (
            <li key={step.title} className="trace-row">
              <div aria-hidden="true" className="trace-track">
                {[0, 1, 2].map((guide) => (
                  <span key={guide} className="trace-guide" style={{ left: laneCenter(guide) }} />
                ))}
                {previous !== null && previous !== lane && (
                  <span
                    className="trace-shift"
                    style={{
                      left: laneCenter(Math.min(previous, lane)),
                      width: `${Math.abs(previous - lane) * (100 / 3)}%`,
                    }}
                  />
                )}
                <span
                  className="trace-run"
                  data-first={index === 0 ? '' : undefined}
                  data-last={last ? '' : undefined}
                  style={{ left: laneCenter(lane) }}
                />
                <span
                  className="trace-dot"
                  style={{ left: laneCenter(lane), '--lane-color': layerOf[step.lane].color } as CSSProperties}
                />
              </div>
              <div className="min-w-0">
                <p className="annot">
                  {String(index + 1).padStart(2, '0')} / {layerOf[step.lane].title}
                </p>
                <h3 className="mt-1 text-lg font-medium text-ink">{step.title}</h3>
                <p className="apple-copy mt-1 max-w-[60ch]">{step.detail}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </figure>
  )
}
