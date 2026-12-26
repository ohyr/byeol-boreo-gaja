// Flags planted on the moon.
//
// In 2022 they lived in the project's database, so every visitor saw everyone's flags. They do
// again: the server keeps them (server/core/flag-field.ts) and this file is shared by both sides,
// so it must stay free of browser and server APIs. Flags planted before that, or while the server
// cannot take them, are kept in the browser that planted them.

import { isValidNickname, normalizeNickname } from './nickname.ts'
import { randomId } from './random-id.ts'

export interface Flag {
  id: string
  nickname: string
  message: string
  /** ISO 8601 timestamp. */
  plantedAt: string
  /** Kept in this browser only, so nobody else sees it. */
  local?: boolean
}

export interface FlagRepository {
  /** Newest first. */
  list(): Promise<Flag[]>
  plant(nickname: string, message: string): Promise<Flag>
}

export const FLAG_MESSAGE_MAX_LENGTH = 40
/** Oldest flags beyond this are dropped from a browser's own store. */
export const FLAG_LIMIT = 50
/** Flags the shared store keeps; older ones are dropped. */
export const SHARED_FLAG_LIMIT = 200
/** Newest flags a visitor is sent: as many as the moon shows. */
export const FLAGS_SENT = 30
/** Where the shared flags are read and planted. */
export const FLAGS_ENDPOINT = '/api/flags'

const STORAGE_KEY = 'byeol-boreo-gaja:flags'

/** Always there, so the first visitor does not find an empty field. */
export const BUILT_IN_FLAGS: readonly Flag[] = [
  {
    id: 'moon-rabbit',
    nickname: '달토끼',
    message: '달에 온 걸 환영해! 퀴즈를 다 맞히면 너도 깃발을 꽂을 수 있어.',
    plantedAt: '2022-05-27T12:00:00+09:00',
  },
]

export function normalizeMessage(input: string): string {
  return input.trim().replace(/\s+/g, ' ')
}

export function isValidMessage(input: string): boolean {
  const message = normalizeMessage(input)
  return message.length > 0 && [...message].length <= FLAG_MESSAGE_MAX_LENGTH
}

function isFlag(value: unknown): value is Flag {
  if (typeof value !== 'object' || value === null) return false
  const flag = value as Record<string, unknown>
  return ['id', 'nickname', 'message', 'plantedAt'].every((key) => typeof flag[key] === 'string')
}

/** The part of web storage this needs (spelled out, since the server side has no DOM types). */
interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

interface LocalOptions {
  /** Asked for anew each time: in a browser that lets sites keep nothing, touching `localStorage` throws. */
  storage: () => KeyValueStore
  now?: () => Date
  makeId?: () => string
}

/** Keeps flags in web storage: only this browser sees them. */
export function createLocalFlagRepository({ storage, now = () => new Date(), makeId = randomId }: LocalOptions): FlagRepository {
  const read = (): Flag[] => {
    try {
      const parsed: unknown = JSON.parse(storage().getItem(STORAGE_KEY) ?? '[]')
      return Array.isArray(parsed) ? parsed.filter(isFlag) : []
    } catch {
      // Unreadable data is treated as no flags rather than breaking the moon.
      return []
    }
  }

  return {
    list: () => Promise.resolve([...read().map(asLocal), ...BUILT_IN_FLAGS]),
    plant: async (nickname, message) => {
      if (!isValidMessage(message)) throw new Error('The message is empty or too long.')
      const flag: Flag = { id: makeId(), nickname, message: normalizeMessage(message), plantedAt: now().toISOString() }
      storage().setItem(STORAGE_KEY, JSON.stringify([flag, ...read()].slice(0, FLAG_LIMIT)))
      return asLocal(flag)
    },
  }
}

const asLocal = (flag: Flag): Flag => ({ ...flag, local: true })

/** What a browser sends to plant a flag. */
export interface PlantRequest {
  nickname: string
  message: string
}

/** A plant request as the server receives it: checked and tidied, or null if it is not one. */
export function parsePlantRequest(body: unknown): PlantRequest | null {
  if (typeof body !== 'object' || body === null) return null
  const { nickname, message } = body as Record<string, unknown>
  if (typeof nickname !== 'string' || typeof message !== 'string') return null
  if (!isValidNickname(nickname) || !isValidMessage(message)) return null
  return { nickname: normalizeNickname(nickname), message: normalizeMessage(message) }
}

/** Everyone's flags in one list, newest first, each once. The built-in flag is always there. */
export function mergeFlags(...lists: readonly (readonly Flag[])[]): Flag[] {
  const byId = new Map<string, Flag>()
  for (const flag of [...lists.flat(), ...BUILT_IN_FLAGS]) if (!byId.has(flag.id)) byId.set(flag.id, flag)
  return [...byId.values()].sort((a, b) => Date.parse(b.plantedAt) - Date.parse(a.plantedAt))
}

/** Why a flag could not be planted, in words the rabbit can say. */
export class PlantError extends Error {
  readonly reason: 'invalid' | 'busy'

  constructor(reason: 'invalid' | 'busy') {
    super(reason === 'busy' ? 'Too many flags from here just now.' : 'The flag was refused.')
    this.reason = reason
  }
}

interface SharedOptions {
  fetch: typeof fetch
  /** Where flags go when the server cannot take them, and where older ones already are. */
  local: FlagRepository
  endpoint?: string
}

/**
 * Flags everyone sees, kept by the server. Flags this browser planted before the server kept them
 * are shown too (to this browser only), and if the server is down, or its field has taken enough
 * flags for now, a flag is still planted, in this browser, rather than lost.
 */
export function createSharedFlagRepository({ fetch, local, endpoint = FLAGS_ENDPOINT }: SharedOptions): FlagRepository {
  const remote = async (): Promise<Flag[]> => {
    const response = await fetch(endpoint, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(`Flags answered ${response.status}`)
    const body: unknown = await response.json()
    const flags = typeof body === 'object' && body !== null ? (body as { flags?: unknown }).flags : null
    return Array.isArray(flags) ? flags.filter(isFlag) : []
  }

  return {
    list: async () => {
      const mine = await local.list()
      try {
        return mergeFlags(await remote(), mine)
      } catch {
        return mergeFlags(mine)
      }
    },
    plant: async (nickname, message) => {
      let response: Response
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ nickname, message } satisfies PlantRequest),
        })
      } catch {
        return local.plant(nickname, message)
      }
      if (response.status === 429) throw new PlantError('busy')
      if (response.status >= 400 && response.status < 500) throw new PlantError('invalid')
      if (!response.ok) return local.plant(nickname, message)
      const body: unknown = await response.json()
      const flag = typeof body === 'object' && body !== null ? (body as { flag?: unknown }).flag : null
      if (!isFlag(flag)) return local.plant(nickname, message)
      return flag
    },
  }
}

/** "2026년 12월 1일 14시 5분", in the visitor's own time zone. */
export function formatPlantedAt(plantedAt: string): string {
  const date = new Date(plantedAt)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${date.getHours()}시 ${date.getMinutes()}분`
}
