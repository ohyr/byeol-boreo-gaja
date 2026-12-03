// The second floor, described as boxes: a long white hall with tall windows down both sides, beams
// across the ceiling and a freestanding panel behind each picture. `GalleryRoom.tsx` draws it.
// The floor is at y = 0; the hall runs along z, and the lifts stand against its two end walls.

import type { Vec3 } from '@/scenes/shared/placement'
import { HANGINGS, type Hanging } from './layout'

export interface Box {
  size: Vec3
  /** The middle of the box. */
  position: Vec3
}

/** The inside of the hall reaches this far from the middle, sideways (x) and lengthways (z). */
export const HALF_WIDTH = 31.5
export const HALF_LENGTH = 57
export const CEILING = 13
const WALL = 1

/** Eleven windows in each long wall. `sill` and `head` are the heights of an opening's lower and upper edge. */
export const WINDOW = { count: 11, pitch: 9.5, width: 5.6, sill: 1.6, head: 10.6 } as const
/** Where the bar across each window is. */
export const TRANSOM = WINDOW.sill + (WINDOW.head - WINDOW.sill) * 0.62

export const WINDOW_CENTRES: readonly number[] = Array.from(
  { length: WINDOW.count },
  (_, index) => (index - (WINDOW.count - 1) / 2) * WINDOW.pitch,
)

/** The panel a picture hangs on. All the pictures are narrower than 5.4 and lower than 5. */
export const PANEL = { width: 6.4, height: 8.6, depth: 0.5 } as const

/** The panel behind a picture: its front is right behind the picture, which faces +z. */
export function panelOf(hanging: Hanging): Box {
  const [x, , z] = hanging.position
  return { size: [PANEL.width, PANEL.height, PANEL.depth], position: [x, PANEL.height / 2, z - PANEL.depth / 2 - 0.01] }
}

export const PANELS: readonly Box[] = HANGINGS.map(panelOf)

/** A dark foot under each panel, a little wider than the panel itself. */
export const PANEL_FEET: readonly Box[] = PANELS.map(({ position: [x, , z] }) => ({
  size: [PANEL.width + 0.1, 0.35, PANEL.depth + 0.1],
  position: [x, 0.175, z],
}))

/** A long wall: the strip under the windows, the strip over them, and the piers between them. */
function sideWall(side: -1 | 1): Box[] {
  const x = side * (HALF_WIDTH + WALL / 2)
  const length = 2 * (HALF_LENGTH + WALL)
  const boxes: Box[] = [
    { size: [WALL, WINDOW.sill, length], position: [x, WINDOW.sill / 2, 0] },
    { size: [WALL, CEILING - WINDOW.head, length], position: [x, (CEILING + WINDOW.head) / 2, 0] },
  ]
  // Each pier runs from the end of one opening (or of the wall) to the start of the next.
  let from = -length / 2
  for (const centre of [...WINDOW_CENTRES, Infinity]) {
    const to = Math.min(centre - WINDOW.width / 2, length / 2)
    boxes.push({ size: [WALL, WINDOW.head - WINDOW.sill, to - from], position: [x, (WINDOW.head + WINDOW.sill) / 2, (from + to) / 2] })
    from = centre + WINDOW.width / 2
  }
  return boxes
}

function endWall(side: -1 | 1): Box {
  return { size: [2 * HALF_WIDTH, CEILING, WALL], position: [0, CEILING / 2, side * (HALF_LENGTH + WALL / 2)] }
}

/** Walls and ceiling, all one white surface. */
export const SHELL: readonly Box[] = [
  ...sideWall(-1),
  ...sideWall(1),
  endWall(-1),
  endWall(1),
  { size: [2 * (HALF_WIDTH + WALL), 0.5, 2 * (HALF_LENGTH + WALL)], position: [0, CEILING + 0.25, 0] },
]

/** Beams across the ceiling, one over each pier. */
export const BEAMS: readonly Box[] = Array.from({ length: WINDOW.count + 1 }, (_, index) => ({
  size: [2 * HALF_WIDTH, 0.9, 0.7],
  position: [0, CEILING - 0.45, (index - WINDOW.count / 2) * WINDOW.pitch],
}))

/** Thin frames in the windows: a rim around each opening, a post up the middle and a bar across. */
export const FRAMES: readonly Box[] = ([-1, 1] as const).flatMap((side) => {
  const x = side * (HALF_WIDTH + WALL / 2)
  const height = WINDOW.head - WINDOW.sill
  const middle = (WINDOW.head + WINDOW.sill) / 2
  return WINDOW_CENTRES.flatMap((z): Box[] => [
    { size: [0.3, 0.14, WINDOW.width], position: [x, WINDOW.sill + 0.07, z] },
    { size: [0.3, 0.14, WINDOW.width], position: [x, WINDOW.head - 0.07, z] },
    { size: [0.3, height, 0.14], position: [x, middle, z - WINDOW.width / 2 + 0.07] },
    { size: [0.3, height, 0.14], position: [x, middle, z + WINDOW.width / 2 - 0.07] },
    { size: [0.2, height, 0.16], position: [x, middle, z] },
    { size: [0.2, 0.16, WINDOW.width], position: [x, TRANSOM, z] },
  ])
})

/** A dark strip along the foot of every wall, so the pale walls and the pale floor do not run together. */
export const SKIRTING: readonly Box[] = ([-1, 1] as const).flatMap((side): Box[] => [
  { size: [0.12, 0.45, 2 * HALF_LENGTH], position: [side * (HALF_WIDTH - 0.06), 0.225, 0] },
  { size: [2 * HALF_WIDTH, 0.45, 0.12], position: [0, 0.225, side * (HALF_LENGTH - 0.06)] },
])

/** Everything a visitor can walk into: the floor, the four walls, the ceiling and the panels. */
export const SOLIDS: readonly Box[] = [
  { size: [2 * (HALF_WIDTH + WALL), 2, 2 * (HALF_LENGTH + WALL)], position: [0, -1, 0] },
  { size: [WALL, CEILING, 2 * (HALF_LENGTH + WALL)], position: [-(HALF_WIDTH + WALL / 2), CEILING / 2, 0] },
  { size: [WALL, CEILING, 2 * (HALF_LENGTH + WALL)], position: [HALF_WIDTH + WALL / 2, CEILING / 2, 0] },
  endWall(-1),
  endWall(1),
  { size: [2 * (HALF_WIDTH + WALL), 0.5, 2 * (HALF_LENGTH + WALL)], position: [0, CEILING + 0.25, 0] },
  ...PANELS,
]

/**
 * Where the sun stands outside the -x windows: how high, and how far round toward +z. High enough
 * that its light stops short of the panels nearest those windows, which would otherwise have to shade it.
 */
const SUN = { elevationDeg: 63, azimuthDeg: 22 } as const

/** A patch of floor lit through one pane, as its four corners (x, z) in order round the patch. */
export type SunPatch = readonly [[number, number], [number, number], [number, number], [number, number]]

/** Where light through a point of the -x wall, `height` above the floor, lands. */
function sunlit(height: number, z: number): [number, number] {
  const reach = height / Math.tan((SUN.elevationDeg * Math.PI) / 180)
  const azimuth = (SUN.azimuthDeg * Math.PI) / 180
  return [-HALF_WIDTH + reach * Math.cos(azimuth), z + reach * Math.sin(azimuth)]
}

/** The light that falls on the floor through the four panes of every -x window. */
export const SUN_PATCHES: readonly SunPatch[] = WINDOW_CENTRES.flatMap((centre) => {
  const bar = 0.14
  const columns = [
    [centre - WINDOW.width / 2 + bar, centre - bar],
    [centre + bar, centre + WINDOW.width / 2 - bar],
  ] as const
  const rows = [
    [WINDOW.sill + bar, TRANSOM - bar],
    [TRANSOM + bar, WINDOW.head - bar],
  ] as const
  return columns.flatMap(([left, right]) =>
    rows.map(([low, high]): SunPatch => [sunlit(low, left), sunlit(low, right), sunlit(high, right), sunlit(high, left)]),
  )
})
