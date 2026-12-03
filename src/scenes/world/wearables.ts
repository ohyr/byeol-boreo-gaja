import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three'
import type { Wearable } from '@/scenes/shared/Character'
import type { NpcDef, WornThing } from './world-data'

// The things the townspeople have on, built in code in the units of their models (a townsperson
// is about three units tall). Each is made about its own origin: where it touches the wearer.

const FELT = new MeshStandardMaterial({ color: '#17171d', roughness: 0.6 })
const RIBBON = new MeshStandardMaterial({ color: '#b3202e', roughness: 0.55 })

/** A magician's top hat: a crown a little wider at the top, a flat brim and a red ribbon. Its origin is under the brim. */
const HAT_BRIM = new CylinderGeometry(0.4, 0.4, 0.04, 28).translate(0, 0.02, 0)
const HAT_CROWN = new CylinderGeometry(0.25, 0.21, 0.5, 24).translate(0, 0.29, 0)
const HAT_RIBBON = new CylinderGeometry(0.226, 0.217, 0.1, 24).translate(0, 0.09, 0)

function topHat(): Object3D {
  return new Group().add(new Mesh(HAT_BRIM, FELT), new Mesh(HAT_CROWN, FELT), new Mesh(HAT_RIBBON, RIBBON))
}

const BUILDERS: Record<WornThing['kind'], () => Object3D> = { 'top-hat': topHat }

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
