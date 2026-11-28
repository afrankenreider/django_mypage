import ExplodedFigure from './ExplodedFigure'
import { machineLayers } from './machineModel'

/**
 * Fig. 1: an isometric machine in three assemblies. It is decoration: the
 * machine comes apart once on load, callouts follow each assembly up, and
 * hovering an assembly isolates it.
 */
export default function MachineFigure() {
  return (
    <ExplodedFigure
      number={1}
      assemblies={machineLayers}
      label="Isometric drawing of a machine in three assemblies: a display module, a logic board, and a chassis."
    />
  )
}
