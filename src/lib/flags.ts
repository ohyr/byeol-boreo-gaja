// Flags planted on the moon.
//
// In 2022 they lived in the project's database, so every visitor saw everyone's flags. The server is
// gone; until its replacement exists, flags are kept in this browser only. Everything goes through
// FlagRepository, so swapping in a shared store later touches nothing else.

export interface Flag {
  id: string
  nickname: string
  message: string
  /** ISO 8601 timestamp. */
  plantedAt: string
}

export interface FlagRepository {
  /** Newest first. */
  list(): Promise<Flag[]>
  plant(nickname: string, message: string): Promise<Flag>
}

export const FLAG_MESSAGE_MAX_LENGTH = 40
/** Oldest flags beyond this are dropped. */
export const FLAG_LIMIT = 50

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

interface LocalOptions {
  storage: Pick<Storage, 'getItem' | 'setItem'>
  now?: () => Date
  makeId?: () => string
}

/** Keeps flags in web storage: only this browser sees them. */
export function createLocalFlagRepository({ storage, now = () => new Date(), makeId = () => crypto.randomUUID() }: LocalOptions): FlagRepository {
  const read = (): Flag[] => {
    try {
      const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]')
      return Array.isArray(parsed) ? parsed.filter(isFlag) : []
    } catch {
      // Unreadable data is treated as no flags rather than breaking the moon.
      return []
    }
  }

  return {
    list: () => Promise.resolve([...read(), ...BUILT_IN_FLAGS]),
    plant: (nickname, message) => {
      if (!isValidMessage(message)) return Promise.reject(new Error('The message is empty or too long.'))
      const flag: Flag = { id: makeId(), nickname, message: normalizeMessage(message), plantedAt: now().toISOString() }
      storage.setItem(STORAGE_KEY, JSON.stringify([flag, ...read()].slice(0, FLAG_LIMIT)))
      return Promise.resolve(flag)
    },
  }
}

/** "2026년 12월 1일 14시 5분", in the visitor's own time zone. */
export function formatPlantedAt(plantedAt: string): string {
  const date = new Date(plantedAt)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${date.getHours()}시 ${date.getMinutes()}분`
}
