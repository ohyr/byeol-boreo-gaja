import { FIGURE_SIZE, type FigureId } from '@/scenes/figures/figure-spot'

// The pilot of the shuttle, who waits beside it in the town and again on the moon: 이빙빙, a bear
// cub in a space suit, built in code (`figures/LittleAstronaut.tsx`).

export const PILOT_FIGURE: FigureId = 'little-astronaut'
/** Its size in the town, a little taller than the player. The moon is built larger, and so is everyone on it. */
export const PILOT_SCALE = 1.3
/** How tall it stands and how wide its body is, before scaling: for clicks and collisions. */
export const PILOT_SIZE = FIGURE_SIZE[PILOT_FIGURE]
