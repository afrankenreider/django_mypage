import { box, cylinder, onLeft, onRight, onTop, range, type Assembly, type Part } from './iso'
import {
  buildLayers,
  djangoApps,
  endpoints,
  forecastModels,
  gunicornWorkers,
  routes,
  type LayerKey,
} from '../../data/siteBuild'

/**
 * The How it's built stack figure: this site as an object. Unlike the hero machine, the parts here
 * stand for real things, and the repeated ones are sized from the lists in
 * data/siteBuild.ts: one cartridge per route, one socket per API endpoint,
 * one cylinder per forecast model, one sled per gunicorn worker.
 */

/** The dyno: gunicorn, its workers, the router, config vars, and the database. */
function platform(): Part[] {
  const deck = onTop(10)
  const feet = [
    [6, 6],
    [180, 6],
    [6, 120],
    [180, 120],
  ].map(([x, y]) => box(x, y, 0, 14, 14, 4, 'lo'))

  const plate = box(0, 0, 4, 200, 140, 6, 'lo', [
    deck.rect(5, 5, 190, 130, 'faint'),
    ...[22, 178].flatMap((x) => [10, 130].map((y) => deck.circle(x, y, 1.2, 'dot'))),
    ...range(25).map((index) =>
      onRight(200).line(10 + index * 5, 10, 10 + index * 5, index % 5 === 0 ? 6.5 : 8.5, 'faint'),
    ),
  ])

  const posts = [
    [2, 2],
    [190, 2],
    [2, 130],
    [190, 130],
  ].map(([x, y]) => box(x, y, 10, 8, 8, 24, 'mid', [onTop(34).circle(x + 4, y + 4, 1.4, 'dot')]))

  const master = box(14, 16, 10, 48, 30, 20, 'mid', [
    ...range(7).map((index) => onTop(30).line(20 + index * 6, 21, 20 + index * 6, 41)),
    onRight(62).rect(20, 13, 10, 6, 'glass'),
    onRight(62).rect(36, 15, 4, 2.5, 'lit'),
    onLeft(46).rect(20, 14, 24, 8, 'faint'),
  ])

  const workers = range(gunicornWorkers).map((index) => {
    const y = 52 + index * 14
    return box(14, y, 10, 48, 10, 16, 'mid', [
      onTop(26).line(18, y + 5, 58, y + 5, 'faint'),
      onRight(62).rect(y + 3.5, 18, 3, 3, 'lit'),
      onLeft(y + 10).rect(20, 14, 18, 6, 'faint'),
    ])
  })

  const slug = box(72, 16, 10, 56, 40, 12, 'mid', [
    onTop(22).rect(76, 20, 48, 32, 'faint'),
    ...range(5).map((index) => onTop(22).line(80, 25 + index * 5, 80 + (index % 2 === 0 ? 36 : 26), 25 + index * 5, 'faint')),
    onLeft(56).rect(78, 13.5, 20, 4, 'faint'),
  ])

  const router = box(138, 16, 10, 48, 30, 16, 'mid', [
    ...range(4).map((index) => onRight(186).rect(19 + index * 6.5, 12.5, 5, 6, 'glass')),
    ...range(4).map((index) => onRight(186).rect(20 + index * 6.5, 21, 3, 1.5, 'lit')),
    ...[24, 28, 32].map((y) => onTop(26).line(144, y, 166, y, 'faint')),
  ])

  const bus = box(72, 66, 10, 50, 6, 4, 'lo', [onTop(14).line(75, 69, 119, 69, 'faint')])

  const config = box(72, 92, 10, 46, 30, 8, 'mid', [
    ...range(4).flatMap((index) => [
      onTop(18).line(77, 98 + index * 6, 104, 98 + index * 6, 'faint'),
      onTop(18).circle(110, 98 + index * 6, 1, 'dot'),
    ]),
  ])

  // The database: a stack of platters, the subject of this assembly.
  const platters = [10, 19, 28].map((z, index) =>
    cylinder(
      160,
      96,
      z,
      22,
      index === 2 ? 6 : 8,
      'hi',
      index === 2 ? [onTop(34).circle(160, 96, 15, 'faint'), onTop(34).circle(160, 96, 2.2, 'lit')] : [],
    ),
  )

  return [...feet, plate, ...posts, master, ...workers, slug, router, bus, config, ...platters]
}

/** The Django board: the URL resolver, the apps, the API sockets, and the models. */
function django(): Part[] {
  const surface = onTop(37)

  const pcb = box(2, 2, 34, 196, 136, 3, 'mid', [
    surface.rect(5, 5, 190, 130, 'faint'),
    ...[6, 194].flatMap((x) => [6, 134].map((y) => surface.circle(x, y, 1.6))),
    // Resolver to the apps.
    ...range(5).map((index) => surface.line(68, 34 + index * 5, 78, 34 + index * 5, 'faint')),
    // Resolver to the API sockets.
    ...range(6).map((index) =>
      surface.path(
        [
          [84 + index * 6, 76],
          [84 + index * 6, 96],
          [70 + index * 12, 108],
        ],
        'faint',
      ),
    ),
    // Resolver to WhiteNoise.
    ...range(4).map((index) => surface.line(126, 38 + index * 7, 140, 38 + index * 7, 'faint')),
  ])

  const resolver = [
    box(78, 28, 37, 48, 48, 2, 'lo'),
    box(82, 32, 39, 40, 40, 5, 'hi', [
      onTop(44).rect(86, 36, 32, 32, 'faint'),
      onTop(44).rect(92, 42, 20, 20, 'lit'),
      onTop(44).circle(88.5, 38.5, 1, 'dot'),
      ...range(12).map((index) => onRight(122).line(35 + index * 3, 39, 35 + index * 3, 41.5, 'faint')),
      ...range(12).map((index) => onLeft(72).line(85 + index * 3, 39, 85 + index * 3, 41.5, 'faint')),
    ]),
  ]

  const apps = djangoApps.flatMap((_, index) => {
    const y = 32 + index * 12
    return [
      box(14, y - 1, 37, 54, 5, 2, 'lo'),
      box(16, y, 39, 50, 3, 11, 'mid', [
        ...range(5).map((chip) => onLeft(y + 3).rect(19 + chip * 9, 42, 6, 6, 'faint')),
      ]),
    ]
  })

  const models = forecastModels.map((_, index) =>
    cylinder(22 + index * 13, 76, 37, 5, 10, 'hi', [onTop(47).circle(22 + index * 13, 76, 2.4, 'faint')]),
  )

  const whitenoise = [
    box(140, 24, 37, 44, 42, 2, 'mid'),
    ...range(6).map((index) => box(140, 26 + index * 7, 39, 44, 3, 9, 'hi')),
  ]

  const admin = box(140, 80, 37, 26, 18, 6, 'mid', [onTop(43).rect(143, 83, 16, 12, 'glass'), onTop(43).circle(162, 89, 1.2, 'lit')])

  // One socket per API route: lit where a page calls it, dark where none does.
  const sockets = endpoints.map((endpoint, index) => {
    const x = 14 + index * 14
    return box(x, 112, 37, 10, 10, 4, 'mid', [
      onTop(41).rect(x + 2, 114, 6, 6, endpoint.usedBy ? 'lit' : 'glass'),
    ])
  })

  const standoffs = [
    [10, 10],
    [190, 10],
    [10, 130],
    [190, 130],
  ].map(([x, y]) => cylinder(x, y, 37, 2.5, 15, 'mid'))

  return [pcb, ...resolver, ...apps, ...models, ...whitenoise, admin, ...sockets, ...standoffs]
}

/** The browser: the page on screen, a rack of route chunks, tokens, and fonts. */
function browser(): Part[] {
  const deck = onTop(55)
  const glass = onTop(59)

  const carrier = box(6, 6, 52, 188, 128, 3, 'mid', [
    deck.rect(9, 9, 182, 122, 'faint'),
    ...[12, 188].flatMap((x) => [12, 128].map((y) => deck.circle(x, y, 1.4, 'dot'))),
  ])

  // The home page in miniature: rails, header, the hero split, and the bento.
  const page = [
    glass.line(24, 19, 24, 93, 'faint'),
    glass.line(114, 19, 114, 93, 'faint'),
    glass.line(24, 25, 114, 25, 'faint'),
    glass.circle(28, 22, 1, 'lit'),
    glass.line(31, 22, 40, 22, 'line'),
    glass.line(28, 31, 52, 31, 'lit-line'),
    glass.line(28, 36, 60, 36, 'lit-line'),
    glass.line(28, 43, 60, 43, 'line'),
    glass.line(28, 47, 54, 47, 'line'),
    glass.line(66, 27, 66, 53, 'faint'),
    glass.rect(72, 30, 36, 19, 'faint'),
    glass.circle(90, 39.5, 1.6, 'lit'),
    glass.line(24, 56, 114, 56, 'faint'),
    glass.rect(28, 60, 49, 14, 'faint'),
    glass.rect(80, 60, 30, 14, 'faint'),
    glass.rect(28, 77, 30, 13, 'faint'),
    glass.rect(61, 77, 49, 13, 'faint'),
  ]

  const screen = box(14, 14, 55, 110, 84, 4, 'lo', [glass.rect(17, 17, 104, 78, 'glass'), ...page])

  // One cartridge per route. Home is in the main bundle, so it stands taller and lit.
  // The pitch shrinks as routes are added, so the cartridges always fit the rack.
  const rack = box(132, 14, 55, 52, 84, 2, 'lo')
  const pitch = Math.min(9, 78 / routes.length)
  const depth = Math.round(pitch * 0.58 * 10) / 10
  const chunks = routes.map((route, index) => {
    const y = 17 + index * pitch
    const height = route.eager ? 16 : 11
    return box(136, y, 57, 44, depth, height, route.eager ? 'hi' : 'mid', [
      onTop(57 + height).line(140, y + depth / 2, 170, y + depth / 2, 'faint'),
      ...(route.eager ? [onRight(180).rect(y + depth / 2 - 1, 57 + height - 4, 2, 2, 'lit')] : []),
    ])
  })

  // The neutral ramp from the tokens, ending in the one accent.
  const tones = ['lo', 'lo', 'mid', 'mid', 'hi', 'hi'] as const
  const swatches = [
    ...tones.map((tone, index) => box(18 + index * 15, 106, 55, 12, 12, 3, tone)),
    box(18 + tones.length * 15, 106, 55, 12, 12, 3, 'hi', [onTop(58).rect(20 + tones.length * 15, 108, 8, 8, 'lit')]),
  ]

  // Display, body, and mono faces.
  const fonts = range(3).map((index) =>
    box(134 + index * 17, 106, 55, 14, 12, 4 + (2 - index) * 2, 'mid', [
      onTop(59 + (2 - index) * 2).line(137 + index * 17, 109, 145 + index * 17, 109, 'faint'),
      onTop(59 + (2 - index) * 2).line(137 + index * 17, 113, 143 + index * 17, 113, 'faint'),
    ]),
  )

  return [carrier, screen, rack, ...chunks, ...swatches, ...fonts]
}

const lifts: Record<LayerKey, number> = { browser: 156, django: 78, platform: 0 }
const builders: Record<LayerKey, () => Part[]> = { browser, django, platform }

/** The site, from the top down. */
export const stackAssemblies: Assembly<LayerKey>[] = buildLayers.map((layer) => ({
  id: layer.id,
  title: layer.title,
  color: layer.color,
  lift: lifts[layer.id],
  parts: builders[layer.id](),
}))
