import { demos } from './demos'

/**
 * Site-wide figure numbers (DESIGN.md, Figures). Fig. 1 is the hero
 * machine, the demos follow in demos.ts order, and the How it's built
 * figures come after the last demo, so adding a demo never collides.
 */
export const demoFigure = (index: number) => index + 2

const afterDemos = demoFigure(demos.length)

export const figures = {
  hero: 1,
  stack: afterDemos,
  trace: afterDemos + 1,
  tokens: afterDemos + 2,
  paintOrder: afterDemos + 3,
} as const
