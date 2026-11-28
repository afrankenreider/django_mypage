import { box, cylinder, onLeft, onRight, onTop, type Mark, type Part } from './iso'

export type LayerId = 'chat' | 'app' | 'infra'

export interface Layer {
  id: LayerId
  title: string
  description: string
  /** CSS color for the layer's lit parts and its legend swatch. */
  color: string
  /** How far the assembly rises when the machine is taken apart. */
  lift: number
  parts: Part[]
}

const range = (count: number) => Array.from({ length: count }, (_, index) => index)

/** Azure infrastructure: the chassis everything else is mounted in. */
function infrastructure(): Part[] {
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
    // Ruler strip along the right edge: a major tick every fifth.
    ...range(25).map((index) =>
      onRight(200).line(10 + index * 5, 10, 10 + index * 5, index % 5 === 0 ? 6.5 : 8.5, 'faint'),
    ),
    onLeft(140).rect(14, 5.5, 38, 3, 'faint'),
  ])

  const posts = [
    [2, 2],
    [190, 2],
    [2, 130],
    [190, 130],
  ].map(([x, y]) => box(x, y, 10, 8, 8, 24, 'mid', [onTop(34).circle(x + 4, y + 4, 1.4, 'dot')]))

  const rails = [
    box(10, 3, 10, 180, 5, 3, 'mid'),
    box(
      10,
      132,
      10,
      180,
      5,
      3,
      'mid',
      range(35).map((index) =>
        onTop(13).line(15 + index * 5, 137, 15 + index * 5, index % 5 === 0 ? 133 : 135, 'faint'),
      ),
    ),
  ]

  const power = box(14, 16, 10, 48, 46, 22, 'mid', [
    ...range(7).map((index) => onTop(32).line(20 + index * 6, 22, 20 + index * 6, 44)),
    onLeft(62).rect(20, 16, 22, 11, 'faint'),
    ...[18.5, 21.5, 24.5].map((z) => onLeft(62).line(23, z, 39, z, 'faint')),
    onRight(62).rect(22, 14, 10, 8, 'glass'),
    onRight(62).rect(42, 25, 4, 2.5, 'lit'),
  ])

  const fanTop = onTop(24)
  const fan = box(14, 70, 10, 48, 54, 14, 'mid', [
    fanTop.circle(38, 97, 20),
    fanTop.circle(38, 97, 17, 'glass'),
    ...range(8).map((index) => {
      const angle = (index / 8) * Math.PI * 2 + 0.3
      return fanTop.line(
        38 + Math.cos(angle) * 5,
        97 + Math.sin(angle) * 5,
        38 + Math.cos(angle + 0.5) * 16,
        97 + Math.sin(angle + 0.5) * 16,
        'faint',
      )
    }),
    fanTop.circle(38, 97, 5),
    ...[18, 58].flatMap((x) => [74, 120].map((y) => fanTop.circle(x, y, 1, 'dot'))),
    ...range(4).map((index) => onLeft(124).line(22 + index * 10, 14, 22 + index * 10, 20, 'faint')),
  ])

  const sleds = range(5).map((index) =>
    box(72, 16 + index * 10, 10, 56, 8, 14, 'mid', [
      onTop(24).line(76, 20 + index * 10, 122, 20 + index * 10, 'faint'),
      onRight(128).rect(17.5 + index * 10, 19.5, 2, 2, 'lit'),
      onRight(128).line(21 + index * 10, 13, 23 + index * 10, 13, 'faint'),
    ]),
  )

  const network = box(138, 16, 10, 48, 30, 16, 'mid', [
    ...range(4).map((index) => onRight(186).rect(19 + index * 6.5, 12.5, 5, 6, 'glass')),
    ...range(4).map((index) => onRight(186).rect(20 + index * 6.5, 21, 3, 1.5, 'lit')),
    onTop(26).rect(144, 21, 22, 12, 'faint'),
    ...[24, 27, 30].map((y) => onTop(26).line(147, y, 163, y, 'faint')),
    ...[142, 182].map((x) => onTop(26).circle(x, 42, 1, 'dot')),
  ])

  const backplane = box(72, 72, 10, 114, 8, 8, 'hi', [
    onTop(18).rect(75, 74.5, 108, 3, 'glass'),
    ...range(18).map((index) => onTop(18).line(78 + index * 6, 74.5, 78 + index * 6, 77.5, 'faint')),
  ])

  const busBar = box(72, 90, 10, 114, 6, 4, 'lo', [onTop(14).line(75, 93, 183, 93, 'faint')])

  const controller = box(72, 104, 10, 50, 22, 10, 'mid', [
    onTop(20).rect(78, 108, 14, 14, 'glass'),
    ...range(4).map((index) => onTop(20).line(98, 109 + index * 4, 116, 109 + index * 4, 'faint')),
    onLeft(126).rect(78, 13, 12, 4, 'faint'),
  ])

  const cells = range(3).map((index) =>
    cylinder(138 + index * 15, 115, 10, 5, 11, 'mid', [
      onTop(21).circle(138 + index * 15, 115, 2.6, 'faint'),
    ]),
  )

  return [...feet, plate, ...posts, ...rails, power, fan, ...sleds, network, backplane, busBar, controller, ...cells]
}

/** The application: a board carrying the backend and the frontend. */
function application(): Part[] {
  const surface = onTop(37)

  const board = box(2, 2, 34, 196, 136, 3, 'mid', [
    surface.rect(5, 5, 190, 130, 'faint'),
    ...[6, 194].flatMap((x) => [6, 134].map((y) => surface.circle(x, y, 1.6))),
    // The bus between the two processors.
    ...range(6).map((index) => surface.line(78, 42 + index * 5, 110, 42 + index * 5, 'faint')),
    // Processor to memory.
    ...range(6).map((index) =>
      surface.path(
        [
          [38 + index * 6, 78],
          [38 + index * 6, 90],
          [44 + index * 6, 96],
          [44 + index * 6, 101],
        ],
        'faint',
      ),
    ),
    // Processor to regulators.
    ...range(5).map((index) => surface.line(158, 36 + index * 8, 168, 36 + index * 8, 'faint')),
    ...range(4).map((index) =>
      surface.path(
        [
          [116 + index * 6, 78],
          [116 + index * 6, 92],
          [110 + index * 6, 98],
        ],
        'faint',
      ),
    ),
  ])

  const processor = (x: number): Part[] => [
    box(x, 30, 37, 48, 48, 2, 'lo'),
    box(x + 4, 34, 39, 40, 40, 5, 'hi', [
      onTop(44).rect(x + 8, 38, 32, 32, 'faint'),
      onTop(44).rect(x + 14, 44, 20, 20, 'lit'),
      onTop(44).circle(x + 10.5, 40.5, 1, 'dot'),
      ...range(12).map((index) => onRight(x + 44).line(37 + index * 3, 39, 37 + index * 3, 41.5, 'faint')),
      ...range(12).map((index) => onLeft(74).line(x + 7 + index * 3, 39, x + 7 + index * 3, 41.5, 'faint')),
    ]),
  ]

  const memory = range(3).flatMap((index) => {
    const y = 102 + index * 9
    return [
      box(28, y - 1, 37, 66, 5, 2, 'lo'),
      box(30, y, 39, 62, 3, 11, 'mid', [
        ...range(6).map((chip) => onLeft(y + 3).rect(33 + chip * 10, 42, 7, 6, 'faint')),
        onTop(50).line(32, y + 1.5, 90, y + 1.5, 'faint'),
      ]),
    ]
  })

  const capacitors = [104, 118].flatMap((y) =>
    range(5).map((index) =>
      cylinder(110 + index * 11, y, 37, 3.5, 9, 'hi', [
        onTop(46).circle(110 + index * 11, y, 1.6, 'faint'),
      ]),
    ),
  )

  const regulators = range(3).map((index) =>
    box(168, 32 + index * 16, 37, 18, 11, 8, 'mid', [
      ...range(4).map((fin) =>
        onTop(45).line(171 + fin * 4, 33 + index * 16, 171 + fin * 4, 42 + index * 16, 'faint'),
      ),
    ]),
  )

  const riser = box(84, 84, 37, 36, 6, 6, 'hi', [
    onTop(43).rect(86, 85.5, 32, 3, 'glass'),
    ...range(7).map((index) => onTop(43).line(89 + index * 4, 85.5, 89 + index * 4, 88.5, 'faint')),
  ])

  const standoffs = [
    [16, 16],
    [124, 16],
    [16, 90],
    [124, 90],
  ].map(([x, y]) => cylinder(x, y, 37, 2.5, 15, 'mid'))

  const smallParts = [
    box(92, 14, 37, 10, 6, 4, 'hi'),
    box(134, 88, 37, 14, 9, 3, 'lo', [onTop(40).rect(136, 90, 10, 5, 'faint')]),
    box(166, 104, 37, 24, 6, 5, 'lo', range(5).map((index) => onTop(42).circle(170 + index * 4, 107, 0.9, 'dot'))),
    box(166, 118, 37, 24, 6, 5, 'lo', range(5).map((index) => onTop(42).circle(170 + index * 4, 121, 0.9, 'dot'))),
  ]

  return [
    board,
    ...processor(30),
    ...processor(110),
    ...memory,
    ...capacitors,
    ...regulators,
    riser,
    ...standoffs,
    ...smallParts,
  ]
}

/** The AI chat: a screen with a conversation on it, and the harness beside it. */
function chat(): Part[] {
  const deck = onTop(55)
  const glass = onTop(59)

  const carrier = box(10, 10, 52, 120, 86, 3, 'mid', [
    deck.rect(13, 13, 114, 80, 'faint'),
    ...[16, 124].flatMap((x) => [16, 90].map((y) => deck.circle(x, y, 1.4, 'dot'))),
    deck.circle(104, 90, 1.7, 'lit'),
    deck.line(92, 90, 99, 90, 'faint'),
  ])

  // The conversation: questions in the edge tone, answers in the layer color.
  const conversation: Mark[] = [
    glass.line(54, 27, 76, 27, 'line'),
    glass.line(26, 34, 62, 34, 'lit-line'),
    glass.line(26, 39, 54, 39, 'lit-line'),
    glass.line(48, 47, 76, 47, 'line'),
    glass.line(26, 54, 66, 54, 'lit-line'),
    glass.line(26, 59, 58, 59, 'lit-line'),
    glass.line(26, 64, 44, 64, 'lit-line'),
    glass.rect(25, 70, 52, 6, 'faint'),
    glass.circle(73, 73, 1.4, 'lit'),
  ]

  const screen = box(18, 18, 55, 66, 66, 4, 'lo', [
    glass.rect(21, 21, 60, 60, 'glass'),
    ...conversation,
    onRight(84).line(24, 57, 78, 57, 'faint'),
  ])

  const sink = box(92, 18, 55, 32, 66, 2, 'mid')
  const fins = range(8).map((index) => box(92, 20 + index * 8, 57, 32, 3, 12, 'hi'))

  const connector = box(22, 86, 55, 58, 5, 3, 'hi', [
    ...range(13).map((index) => onTop(58).line(26 + index * 4, 87, 26 + index * 4, 90, 'faint')),
  ])

  return [carrier, screen, sink, ...fins, connector]
}

/** The platform, from the top of the machine down. */
export const platformLayers: Layer[] = [
  {
    id: 'chat',
    title: 'AI chat',
    description: 'The chat interface built into the platform, and the harness that runs it.',
    color: 'var(--signal)',
    lift: 118,
    parts: chat(),
  },
  {
    id: 'app',
    title: 'Application',
    description: 'Backend and frontend code for the platform itself.',
    color: 'var(--data-teal)',
    lift: 62,
    parts: application(),
  },
  {
    id: 'infra',
    title: 'Azure infrastructure',
    description: 'All of the cloud infrastructure the platform is hosted on.',
    color: 'var(--data-blue)',
    lift: 0,
    parts: infrastructure(),
  },
]

export const platformPartCount = platformLayers.reduce((total, layer) => total + layer.parts.length, 0)
