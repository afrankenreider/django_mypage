import { useState } from 'react'
import { figures } from '../data/figures'

interface Token {
  name: string
  token: string
  role: string
  /** Text and data colors report their contrast against the page. */
  measure?: boolean
}

const groups: { title: string; tokens: Token[] }[] = [
  {
    title: 'Surfaces',
    tokens: [
      { name: 'Page', token: 'page-bg', role: 'Background' },
      { name: 'Surface', token: 'surface-strong', role: 'Menus, selected cells' },
      { name: 'Well', token: 'well', role: 'Figure plates' },
    ],
  },
  {
    title: 'Text',
    tokens: [
      { name: 'Ink', token: 'text-primary', role: 'Headings', measure: true },
      { name: 'Body', token: 'text-body', role: 'Running copy', measure: true },
      { name: 'Muted', token: 'text-secondary', role: 'Annotations', measure: true },
      { name: 'Signal', token: 'signal', role: 'The one accent', measure: true },
    ],
  },
  {
    title: 'Data',
    tokens: [
      { name: 'Mint', token: 'data-teal', role: 'Django, positive values', measure: true },
      { name: 'Sky', token: 'data-blue', role: 'Heroku, C.H. Robinson', measure: true },
      { name: 'Amber', token: 'accent', role: 'Small markers', measure: true },
      { name: 'Red', token: 'negative', role: 'Negative values, errors', measure: true },
    ],
  },
]

type Scheme = 'light' | 'dark'
const schemes: Scheme[] = ['light', 'dark']

/** "#c2410c" to [r, g, b] in 0-255, or null for anything that is not a hex color. */
function parseHex(value: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return null
  const n = parseInt(match[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** WCAG 2.1 relative luminance. */
function luminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

type Readings = Record<Scheme, Record<string, { value: string; ratio: number | null }>>

/** Reads every token's raw value from the stylesheet, so the sheet can't drift from index.css. */
function readTokens(): Readings {
  const style = getComputedStyle(document.documentElement)
  const read = (token: string, scheme: Scheme) => style.getPropertyValue(`--${token}-${scheme}`).trim()
  const result = { light: {}, dark: {} } as Readings
  for (const scheme of schemes) {
    const page = parseHex(read('page-bg', scheme))
    for (const { token, measure } of groups.flatMap((group) => group.tokens)) {
      const value = read(token, scheme)
      const rgb = parseHex(value)
      result[scheme][token] = {
        value,
        ratio: measure && rgb && page ? contrast(rgb, page) : null,
      }
    }
  }
  return result
}

/**
 * The token sheet figure: the color tokens in both schemes side by side, whichever scheme
 * the page is in. Values and contrast ratios are read from the live
 * stylesheet when the sheet mounts.
 */
export default function TokenSheet() {
  const [readings] = useState(readTokens)

  return (
    <figure>
      <figcaption className="annot flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <span>
          <span className="text-ink">Fig. {figures.tokens}</span> / Color tokens, both schemes
        </span>
        <span>Contrast against the page, WCAG 2.1</span>
      </figcaption>

      <div className="token-sheet frame-bleed mt-6">
        {schemes.map((scheme) => (
          <div key={scheme} className={`token-panel scheme-${scheme}`}>
            <p className="annot">
              <span className="text-ink">{scheme === 'light' ? 'Light' : 'Dark'}</span>
            </p>
            {groups.map((group) => (
              <div key={group.title} className="mt-6">
                <h3 className="annot">{group.title}</h3>
                <ul className="mt-2 border-t hairline">
                  {group.tokens.map(({ name, token, role }) => {
                    const reading = readings[scheme][token]
                    return (
                      <li key={token} className="token-row">
                        <span
                          aria-hidden="true"
                          className="token-chip"
                          style={{ background: `var(--${token}-${scheme})` }}
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink">{name}</span>
                          <span className="block truncate text-xs text-muted">{role}</span>
                        </span>
                        <span className="annot text-right">
                          <span className="block text-ink">{reading.value}</span>
                          {reading.ratio !== null && <span className="block">{reading.ratio.toFixed(1)}:1</span>}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>
    </figure>
  )
}
