// Placement of everything in the main world.
//
// Positions, rotations and scales are the values of the 2022 A-Frame scene, read from the running
// original. Rotations are in degrees with A-Frame's Euler order (YXZ); 1 unit is roughly 0.23 m
// (the NPCs are about 7.7 units tall).

import type { Placement, Vec3 } from '@/scenes/shared/placement'
import { SHUTTLE_URL, type ShuttleSpot } from '@/scenes/shared/shuttle-spot'

export type { Placement, Vec3 }

export type BuildingId = 'observatory' | 'library' | 'museum' | 'spaceship' | 'horoscope'

export interface NpcDef {
  id: BuildingId
  /** NPC's name, shown as the dialog title. */
  name: string
  /** The place this NPC introduces. */
  place: string
  /** Where "입장하기" leads, or null while the inside of the place is not built yet. */
  route: string | null
  model: Placement
  /**
   * Exclamation mark floating over the NPC; its x/z is also where the NPC stands. The height is the
   * top of the NPC's model plus 1.3, so the mark clears the head (in 2022 one sat inside a pair of ears).
   */
  mark: { position: Vec3 }
  lines: readonly string[]
}

const MODEL_BASE = '/models/world/'
const model = (file: string) => `${MODEL_BASE}${file}`
export const SKY_TEXTURE = '/textures/sky-world.webp'

/** Height of the asphalt. */
export const ROAD_Y = -1.08
/** Height of the pavements the buildings and NPCs stand on: one curb (0.75) above the road. */
export const PAVEMENT_Y = -0.33

export const GROUND: Placement = { url: model('ground.glb'), position: [0, -5, 0], rotationDeg: [0, -2, 0] }

export const BUILDINGS: readonly Placement[] = [
  { url: model('library.glb'), position: [82.276, 14.178, -183], rotationDeg: [0, 90, 0] },
  { url: model('observatory.glb'), position: [41.511, 29, -56.011], rotationDeg: [0, 90, 0], scale: 120 },
  { url: model('museum.glb'), position: [-54.671, -1.3, -86.823], scale: 2.3 },
]

/**
 * The shuttle is NASA's model now (`Shuttle.tsx`). It is parked where the 2022 one was, pointing the
 * same way and as long: 78 units from nose to tail. The ground there is level, at this height.
 */
export const SHUTTLE: ShuttleSpot = { position: [-56.25, -1.33, -226.79], facingDeg: 140, scale: 2.1 }

/**
 * The fortune teller's house is built in code (`WitchHouse.tsx`), not loaded. It stands where the
 * 2022 one stood: the middle of its floor is here, and its door faces the road (90 degrees is +x).
 */
export const WITCH_HOUSE: { position: Vec3; facingDeg: number } = { position: [-60, PAVEMENT_Y, -160.5], facingDeg: 90 }

/**
 * A satellite circling above the museum, put together from parts of NASA's Satellite Kit. The model
 * is one unit from wing tip to wing tip with its origin in its middle; `position` is the middle of
 * the circle it flies. Size, circle and speed are those of the 2022 one.
 */
export const SATELLITE: Placement = { url: model('satellite.glb'), position: [-69.931, 45.263, -98.965], scale: 51 }
export const SATELLITE_ORBIT_RADIUS = 25
export const SATELLITE_SECONDS_PER_TURN = 24

export const NPCS: readonly NpcDef[] = [
  {
    id: 'observatory',
    name: '오박사',
    place: '천문대',
    route: '/observatory',
    model: { url: model('npc-observatory.glb'), position: [44, 2, -60], rotationDeg: [0, 270, 0], scale: 14 },
    mark: { position: [40.691, 6.9, -59.7] },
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
    model: { url: model('npc-library.glb'), position: [49, 1.8, -179], rotationDeg: [0, 270, 0], scale: 12 },
    mark: { position: [45.986, 6.2, -178.886] },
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
    model: { url: model('npc-museum.glb'), position: [-35, 2.4, -70], rotationDeg: [0, 30, 0], scale: 15 },
    mark: { position: [-33.5, 7.5, -67.4] },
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
    model: { url: model('npc-spaceship.glb'), position: [-45, 2.5, -200], rotationDeg: [0, 60, 0], scale: 15 },
    mark: { position: [-43.33, 7.6, -198.7] },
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
    model: { url: model('npc-horoscope.glb'), position: [-45, 2.5, -156], rotationDeg: [0, 100, 0], scale: 15 },
    mark: { position: [-41.555, 7.6, -156.6] },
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
 * How far from WORLD_SPAWN a new arrival may be dropped. The asphalt is open and level for at
 * least 14 units in every direction (measured on the ground model), so this stays clear of curbs.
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
  GROUND.url,
  ...BUILDINGS.map((building) => building.url),
  SHUTTLE_URL,
  SATELLITE.url,
  ...NPCS.map((npc) => npc.model.url),
]
