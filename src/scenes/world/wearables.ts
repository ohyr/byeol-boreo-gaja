import { BoxGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Wearable } from '@/scenes/shared/wearable'
import type { NpcDef, WornThing } from './world-data'

// The things the townspeople loaded from model files have on or hold, built in code in the units
// of their models: the people are 1.85 tall. Each is made about its own origin: where it touches
// the wearer.

/**
 * A heavy book, closed: boards and spine round a block of pages, with a gilt plate on the front.
 * Its origin is the middle of the back board, which lies against the chest; the spine is at -x.
 */
const BOOK = { width: 0.24, height: 0.32, thick: 0.055, board: 0.007 } as const
const BOOK_CLOTH = new MeshStandardMaterial({ color: '#2d3d7c', roughness: 0.7 })
const BOOK_PAPER = new MeshStandardMaterial({ color: '#efe7d2', roughness: 0.9 })
const GILT = new MeshStandardMaterial({ color: '#dcb65c', roughness: 0.4, metalness: 0.5 })
const BOOK_BOARDS = mergeGeometries([
  new BoxGeometry(BOOK.width, BOOK.height, BOOK.board).translate(0, 0, BOOK.board / 2),
  new BoxGeometry(BOOK.width, BOOK.height, BOOK.board).translate(0, 0, BOOK.thick - BOOK.board / 2),
  new BoxGeometry(BOOK.board, BOOK.height, BOOK.thick).translate(-BOOK.width / 2 + BOOK.board / 2, 0, BOOK.thick / 2),
])
const BOOK_PAGES = new BoxGeometry(BOOK.width - 0.016, BOOK.height - 0.02, BOOK.thick - 2 * BOOK.board).translate(0, 0, BOOK.thick / 2)
const BOOK_PLATE = new BoxGeometry(0.13, 0.05, 0.004).translate(0.004, 0.06, BOOK.thick)

function book(): Object3D {
  return new Group().add(new Mesh(BOOK_BOARDS, BOOK_CLOTH), new Mesh(BOOK_PAGES, BOOK_PAPER), new Mesh(BOOK_PLATE, GILT))
}

/**
 * A quokka's ears: small, round and set wide apart, each a flattened ball with a paler hollow in
 * front. Their origin is the crown of the head, midway between them. The fur is the brown the
 * asset script paints the wearer's hair.
 */
const FUR = new MeshStandardMaterial({ color: '#8f5a33', roughness: 0.8 })
const EAR_HOLLOW = new MeshStandardMaterial({ color: '#d9aa88', roughness: 0.8 })
const EAR = new SphereGeometry(0.055, 18, 12).scale(1, 1, 0.42)
const EAR_INSIDE = new SphereGeometry(0.035, 16, 10).scale(1, 1, 0.3).translate(0, -0.004, 0.017)
const EAR_APART = 0.095

function roundEars(): Object3D {
  const ears = new Group()
  for (const side of [-1, 1]) {
    const ear = new Group().add(new Mesh(EAR, FUR), new Mesh(EAR_INSIDE, EAR_HOLLOW))
    ear.position.set(side * EAR_APART, 0.03, 0)
    // leaning out from the head and turned a little away from each other
    ear.rotation.set(0, side * 0.3, side * -0.4)
    ears.add(ear)
  }
  return ears
}

const BUILDERS: Record<WornThing['kind'], () => Object3D> = { book, 'round-ears': roundEars }

const worn = new Map<string, readonly Wearable[]>()

/** What an NPC has on, ready to be fastened to its model. The same array every time it is asked for. */
export function wearablesOf(npc: NpcDef): readonly Wearable[] | undefined {
  if (!npc.wears) return undefined
  let things = worn.get(npc.id)
  if (!things) {
    things = npc.wears.map(({ kind, ...where }) => ({ ...where, build: BUILDERS[kind] }))
    worn.set(npc.id, things)
  }
  return things
}
