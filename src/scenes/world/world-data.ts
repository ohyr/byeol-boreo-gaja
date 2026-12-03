// Placement of everything in the main world.
//
// The places are where the 2022 A-Frame scene had them, read from the running original; the
// buildings and the people standing there have been replaced since. Rotations of a `Placement` are
// in degrees with A-Frame's Euler order (YXZ); 1 unit is roughly 0.23 m (the player is about 6 tall).

import { FIGURE_SIZE, type FigureId, type FigureSpot } from '@/scenes/figures/figure-spot'
import type { CharacterSpot } from '@/scenes/shared/Character'
import { PILOT_FIGURE, PILOT_SCALE } from '@/scenes/shared/pilot'
import type { Placement, Vec3 } from '@/scenes/shared/placement'
import { SHUTTLE_URL, type ShuttleSpot } from '@/scenes/shared/shuttle-spot'
import { LOT_Y } from './town-plan'

export type { Placement, Vec3 }

export type BuildingId = 'observatory' | 'library' | 'museum' | 'spaceship' | 'horoscope'

/** Something an NPC loaded from a model file has on. `wearables.ts` builds each kind; where it sits is measured from a bone. */
export interface WornThing {
  kind: 'book' | 'round-ears'
  /** The bone it is fastened to, as named in the model file. */
  bone: string
  /** Where it sits, measured from the bone along the bone's own axes, in the model's units. */
  position: Vec3
  rotationDeg?: Vec3
  scale?: number
}

export interface NpcDef {
  id: BuildingId
  /** NPC's name, shown as the dialog title. */
  name: string
  /** The place this NPC introduces. */
  place: string
  /** Where "입장하기" leads, or null while the inside of the place is not built yet. */
  route: string | null
  /** A rigged model loaded from a file, or a figure built in code. */
  model: CharacterSpot | FigureSpot
  /** How tall it stands above the ground (hat and ears included) and how wide its body is, for clicks and collisions. */
  height: number
  radius: number
  /** Exclamation mark floating over the NPC: right above it, clear of its head. */
  mark: { position: Vec3 }
  /** What it has on, if anything. */
  wears?: readonly WornThing[]
  lines: readonly string[]
}

const MODEL_BASE = '/models/world/'
const model = (file: string) => `${MODEL_BASE}${file}`
export const SKY_TEXTURE = '/textures/sky-world.webp'

// The ground itself is built in code: `town-plan.ts` says where its roads, walks and courts are.
export { LOT_Y, ROAD_Y } from './town-plan'

/** A building made in code: the middle of its floor, and which way its door faces (0 is +z, 90 is +x). */
export interface BuildingSpot {
  position: Vec3
  facingDeg: number
}

/**
 * The library is a town house from Quaternius' Buildings Pack: 96 units long, 33 deep and 56 high,
 * with its origin in the middle of its floor. It stands where the 2022 library stood, door toward
 * the road.
 */
export const LIBRARY: Placement = { url: model('library.glb'), position: [68.5, LOT_Y, -186], rotationDeg: [0, 270, 0] }

/** The observatory is built in code (`Observatory.tsx`): a round tower under a dome, door toward the road. */
export const OBSERVATORY: BuildingSpot = { position: [70, LOT_Y, -56], facingDeg: 270 }

/**
 * The museum is built in code too (`Museum.tsx`), under a glass dome from Quaternius' Ultimate Space
 * Kit. Its door looks across the corner of the block at the crossing, as the 2022 one did.
 */
export const MUSEUM: BuildingSpot = { position: [-66, LOT_Y, -91], facingDeg: 45 }
export const MUSEUM_DOME_URL = model('museum-dome.glb')

/**
 * The shuttle is NASA's model now (`Shuttle.tsx`). It is parked where the 2022 one was, pointing the
 * same way and as long: 78 units from nose to tail. The ground there is level, at this height.
 */
export const SHUTTLE: ShuttleSpot = { position: [-56.25, -1.33, -226.79], facingDeg: 140, scale: 2.1 }

/**
 * The fortune teller's house is built in code (`WitchHouse.tsx`), not loaded. It stands where the
 * 2022 one stood: the middle of its floor is here, and its door faces the road (90 degrees is +x).
 */
export const WITCH_HOUSE: BuildingSpot = { position: [-60, LOT_Y, -160.5], facingDeg: 90 }

/**
 * A satellite circling above the museum, put together from parts of NASA's Satellite Kit. The model
 * is one unit from wing tip to wing tip with its origin in its middle; `position` is the middle of
 * the circle it flies, right over the museum's dome. Size, height and speed are those of the 2022 one.
 */
export const SATELLITE: Placement = { url: model('satellite.glb'), position: [MUSEUM.position[0], 45.263, MUSEUM.position[2]], scale: 51 }
export const SATELLITE_ORBIT_RADIUS = 25
export const SATELLITE_SECONDS_PER_TURN = 24

/** How far the exclamation mark floats above the top of an NPC. */
const MARK_GAP = 1.6

/**
 * An NPC standing at (x, z) on the floor of its block. `size` is that of its model, in the model's
 * own units: its height to the top of its hat or ears, and half the width of its body.
 */
function placed<T extends { url: string } | { figure: FigureId }>(
  what: T,
  x: number,
  z: number,
  facingDeg: number,
  scale: number,
  size: { height: number; radius: number },
) {
  const height = size.height * scale
  const position: Vec3 = [x, LOT_Y, z]
  return {
    model: { ...what, position, facingDeg, scale },
    height,
    radius: size.radius * scale,
    mark: { position: [x, LOT_Y + height + MARK_GAP, z] as Vec3 },
  }
}

/** A person loaded from a model file. */
const standing = (file: string, x: number, z: number, facingDeg: number, scale: number, size: { height: number; radius: number }) =>
  placed({ url: model(file) }, x, z, facingDeg, scale, size)

/** A figure built in code (`figures/`). */
const figure = (id: FigureId, x: number, z: number, facingDeg: number, scale: number) => placed({ figure: id }, x, z, facingDeg, scale, FIGURE_SIZE[id])

/** The people of Quaternius' packs are drawn in metres. This makes them a little taller than the player. */
const PERSON_SCALE = 3.6
/** A person to the top of the hair, and half the width of the body. */
const PERSON = { height: 1.86, radius: 0.33 } as const

// The five stand where the 2022 ones stood. Three are people from Quaternius' packs, each made up to
// suit its name; the rabbit and the astronaut are built in code, in the mascot's style.
export const NPCS: readonly NpcDef[] = [
  {
    id: 'observatory',
    name: '오박사',
    place: '천문대',
    route: '/observatory',
    // a grey-haired professor in a white coat
    ...standing('npc-observatory.glb', 40.7, -59.7, 270, PERSON_SCALE, PERSON),
    lines: [
      '안녕! 오늘의 포켓모ㄴ 아니... 여기는 별자리를 관측할 수 있는 천문대야!',
      '오로라와 별을 360° view로 보거나 스텔라리움을 통해 별자리 관측을 할 수 있어! 원하는 지역을 선택해 그 지역의 밤하늘도 볼 수 있어!',
      '궁금하지 않아? 한번 들어가 볼래?',
    ],
  },
  {
    id: 'library',
    name: '박배우',
    place: '도서관',
    route: '/library',
    // an actress in an evening dress, with a heavy book in her arm
    ...standing('npc-library.glb', 46, -178.9, 270, PERSON_SCALE, PERSON),
    // Flat against her chest, under the left arm the asset script bends up to hold it.
    wears: [{ kind: 'book', bone: 'Chest', position: [0, -0.05, 0.12], rotationDeg: [-8, 0, 0] }],
    lines: [
      '(무거워.....) 어? 안녕! 난 박배우야. 여기는 천문학에 대한 정보를 볼 수 있는 도서관이야.',
      '관심 있는 별이나 행성 등 관련된 책을 선택해 정보를 볼 수 있어.',
      '책내용이 너무 흥미로워도 도서관 에티켓 알지? (제발 조용히) 들어가볼래?',
    ],
  },
  {
    id: 'museum',
    name: '윤쿼카',
    place: '인공위성 박물관',
    route: '/museum',
    // a woman in a quokka's browns, with a quokka's round ears
    ...standing('npc-museum.glb', -33.5, -67.4, 45, PERSON_SCALE, { ...PERSON, height: 1.93 }),
    // On the crown of her head, standing out of her hair.
    wears: [{ kind: 'round-ears', bone: 'Head', position: [0, 0.22, 0] }],
    lines: [
      '안녕! 나는 윤쿼카야! 여기는 인공위성과 성운 사진을 볼 수 있는 박물관이야.',
      '1층에선 전시된 인공위성을 볼 수 있고 인공위성을 클릭하면 그에 대한 정보를 볼 수 있어! 그리고 2층엔 멋진 성운 이미지가 있으니 꼭 가보길 바라!',
      '궁금하지? 빨리 들어가보자.',
    ],
  },
  {
    id: 'spaceship',
    name: '이빙빙',
    place: '우주선',
    route: '/spaceship',
    // a bear cub in a space suit, waving from under a glass helmet: the pilot the moon has too
    ...figure(PILOT_FIGURE, -43.3, -198.7, 60, PILOT_SCALE),
    lines: [
      '안녕. 난 이빙빙이야! 이건 다른 행성으로 떠날 수 있는 우주선이야.',
      '우주여행 목적지를 선택하면 떠날 수 있어! 행성에 대한 정보를 볼 수 있고 나만의 깃발을 꽂을 수도 있어.',
      '그럼, 우주선 타고 떠나볼래?',
    ],
  },
  {
    id: 'horoscope',
    name: '권토끼',
    place: '별자리 운세',
    route: '/horoscope',
    // a white rabbit in a magician's top hat as in 2022, in a starry cape, wand in hand
    ...figure('magician-rabbit', -41.6, -156.6, 90, 1.3),
    lines: [
      '어이 거기. 오늘 운세가 심상치 않아... 운세 한번 확인하고 가!',
      '여기에선 12가지 별자리의 운세를 확인 할 수 있어. 너의 생일에 맞는 별자리를 선택해봐!',
      '그럼, 오늘의 운세를 확인해볼래?',
    ],
  },
]

export const NPC_BY_ID: Readonly<Record<BuildingId, NpcDef>> = Object.fromEntries(
  NPCS.map((npc) => [npc.id, npc]),
) as Record<BuildingId, NpcDef>

/** Distance (on the ground plane) within which an NPC can be talked to with the keyboard. */
export const NPC_TALK_RADIUS = 16

/** Where the 2022 camera started: on the road, facing the crossing (-Z). */
export const WORLD_SPAWN: Vec3 = [0, 3, 0]

/**
 * How far from WORLD_SPAWN a new arrival may be dropped. The spawn point is in the crossing of the
 * main road and the south street, and the nearest kerb is 12 units away, so this stays clear of it.
 */
export const SPAWN_SCATTER = 10

/**
 * A starting point somewhere around WORLD_SPAWN. People who walk in at the same moment would
 * otherwise all stand on one spot, inside each other.
 */
export function scatteredSpawn(random: () => number = Math.random): Vec3 {
  // The square root spreads the points evenly over the disc instead of crowding its centre.
  const distance = SPAWN_SCATTER * Math.sqrt(random())
  const angle = random() * Math.PI * 2
  return [WORLD_SPAWN[0] + Math.cos(angle) * distance, WORLD_SPAWN[1], WORLD_SPAWN[2] + Math.sin(angle) * distance]
}

/** The NPC close enough to (x, z) to be talked to, or null. The nearest one wins. */
export function nearestNpc(x: number, z: number, radius = NPC_TALK_RADIUS): BuildingId | null {
  let nearest: BuildingId | null = null
  let best = radius * radius
  for (const npc of NPCS) {
    const dx = npc.mark.position[0] - x
    const dz = npc.mark.position[2] - z
    const distance = dx * dx + dz * dz
    if (distance <= best) {
      best = distance
      nearest = npc.id
    }
  }
  return nearest
}

/** Every model the world loads, for preloading and tests. */
export const WORLD_MODEL_URLS: readonly string[] = [
  LIBRARY.url,
  MUSEUM_DOME_URL,
  SHUTTLE_URL,
  SATELLITE.url,
  ...NPCS.flatMap((npc) => ('url' in npc.model ? [npc.model.url] : [])),
]
