import type { Vec3 } from '@/scenes/shared/placement'

// Characters built in code in the mascot's style (see `avatar/parts.ts`) instead of loaded from a
// model file: the fortune-telling rabbit, the little astronaut who flies the shuttle, the moon
// rabbit pounding rice cakes, and the keepers of the observatory, the library and the museum.

export type FigureId = 'magician-rabbit' | 'little-astronaut' | 'moon-rabbit' | 'professor' | 'reader' | 'quokka-guide'

/** Where a figure stands: like a `CharacterSpot`, but it names a figure instead of a model file. */
export interface FigureSpot {
  figure: FigureId
  /** The ground under its feet. */
  position: Vec3
  /** Which way it looks: 0 is +z, 90 is +x. */
  facingDeg: number
  scale: number
}

/**
 * How tall each figure stands in its own units, to the tip of its ears or its antenna, and half the
 * width of its body. Figures are drawn about as large as the mascot: its head is 4.4 units up.
 */
export const FIGURE_SIZE: Readonly<Record<FigureId, { height: number; radius: number }>> = {
  'magician-rabbit': { height: 5.85, radius: 1.2 },
  'little-astronaut': { height: 5.45, radius: 1.1 },
  /** Without its mortar, which stands in front of it and has a collider of its own. */
  'moon-rabbit': { height: 5.8, radius: 1.05 },
  /** To the hair curling up from his crown. */
  professor: { height: 4.75, radius: 1.1 },
  /** To the end of the pencil in her bun; the book reaches out in front of her. */
  reader: { height: 5.05, radius: 1.1 },
  /** To the top of the flag she holds up. */
  'quokka-guide': { height: 4.9, radius: 1.15 },
}
