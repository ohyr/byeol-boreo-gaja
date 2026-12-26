import { describe, expect, it } from 'vitest'
import {
  BUILT_IN_FLAGS,
  createLocalFlagRepository,
  createSharedFlagRepository,
  FLAG_LIMIT,
  FLAG_MESSAGE_MAX_LENGTH,
  formatPlantedAt,
  isValidMessage,
  mergeFlags,
  parsePlantRequest,
  PlantError,
  type Flag,
} from './flags'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  }
}

function repository(storage = memoryStorage()) {
  let tick = 0
  let id = 0
  return createLocalFlagRepository({
    storage: () => storage,
    now: () => new Date(Date.UTC(2026, 11, 1, 0, 0, tick++)),
    makeId: () => `flag-${++id}`,
  })
}

describe('isValidMessage', () => {
  it('needs something written, within the limit', () => {
    expect(isValidMessage('   ')).toBe(false)
    expect(isValidMessage('별 보러 왔다 감')).toBe(true)
    expect(isValidMessage('가'.repeat(FLAG_MESSAGE_MAX_LENGTH))).toBe(true)
    expect(isValidMessage('가'.repeat(FLAG_MESSAGE_MAX_LENGTH + 1))).toBe(false)
  })
})

describe('local flag repository', () => {
  it('starts with the built-in flag only', async () => {
    expect(await repository().list()).toEqual(BUILT_IN_FLAGS)
  })

  it('lists planted flags newest first, ahead of the built-in one', async () => {
    const flags = repository()
    await flags.plant('별지기', '첫 번째')
    await flags.plant('별지기', '  두   번째 ')
    const list = await flags.list()
    expect(list.map((flag) => flag.message)).toEqual(['두 번째', '첫 번째', BUILT_IN_FLAGS[0]?.message])
    expect(list[0]?.nickname).toBe('별지기')
  })

  it('survives a reload: a new repository reads what the old one wrote', async () => {
    const storage = memoryStorage()
    await repository(storage).plant('별지기', '다시 올게')
    expect((await repository(storage).list())[0]?.message).toBe('다시 올게')
  })

  it('shows the flags that come with the moon where the browser lets nothing be kept', async () => {
    const flags = createLocalFlagRepository({
      storage: () => {
        throw new Error('SecurityError')
      },
    })
    expect(await flags.list()).toEqual(await repository().list())
    await expect(flags.plant('별지기', '다녀감')).rejects.toThrow()
  })

  it('rejects empty and overlong messages without storing anything', async () => {
    const storage = memoryStorage()
    const flags = repository(storage)
    await expect(flags.plant('별지기', '  ')).rejects.toThrow()
    await expect(flags.plant('별지기', '가'.repeat(FLAG_MESSAGE_MAX_LENGTH + 1))).rejects.toThrow()
    expect(storage.data.size).toBe(0)
  })

  it('keeps only the newest flags', async () => {
    const flags = repository()
    for (let i = 0; i < FLAG_LIMIT + 5; i++) await flags.plant('별지기', `깃발 ${i}`)
    const list = await flags.list()
    expect(list).toHaveLength(FLAG_LIMIT + BUILT_IN_FLAGS.length)
    expect(list[0]?.message).toBe(`깃발 ${FLAG_LIMIT + 4}`)
  })

  it('ignores stored data it cannot read', async () => {
    const broken = memoryStorage({ 'byeol-boreo-gaja:flags': '{not json' })
    expect(await repository(broken).list()).toEqual(BUILT_IN_FLAGS)
    const wrongShape = memoryStorage({ 'byeol-boreo-gaja:flags': JSON.stringify([{ id: 1 }, 'x']) })
    expect(await repository(wrongShape).list()).toEqual(BUILT_IN_FLAGS)
  })
})

describe('parsePlantRequest', () => {
  it('accepts a nickname and a message, tidied', () => {
    expect(parsePlantRequest({ nickname: ' 별지기 ', message: ' 또  올게 ' })).toEqual({ nickname: '별지기', message: '또 올게' })
  })

  it('refuses anything else', () => {
    expect(parsePlantRequest(null)).toBeNull()
    expect(parsePlantRequest('깃발')).toBeNull()
    expect(parsePlantRequest({ nickname: '별지기' })).toBeNull()
    expect(parsePlantRequest({ nickname: '', message: '안녕' })).toBeNull()
    expect(parsePlantRequest({ nickname: '별지기', message: '가'.repeat(FLAG_MESSAGE_MAX_LENGTH + 1) })).toBeNull()
    expect(parsePlantRequest({ nickname: 3, message: '안녕' })).toBeNull()
  })
})

const remoteFlag = (id: string, at: string): Flag => ({ id, nickname: '누군가', message: id, plantedAt: at })

describe('mergeFlags', () => {
  it('puts everything in one list, newest first, each flag once, with the built-in one at the end', () => {
    const a = remoteFlag('a', '2026-12-04T10:00:00Z')
    const b = remoteFlag('b', '2026-12-04T12:00:00Z')
    expect(mergeFlags([a], [b, a]).map((flag) => flag.id)).toEqual(['b', 'a', BUILT_IN_FLAGS[0]?.id])
  })
})

/** A stand-in for the server: answers with whatever the test hands it, and remembers what it was sent. */
function fakeFetch(answer: (init?: RequestInit) => Response | Promise<Response>) {
  const calls: RequestInit[] = []
  const fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    calls.push(init ?? {})
    return answer(init)
  }) as typeof globalThis.fetch
  return { fetch, calls }
}

const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('shared flag repository', () => {
  it("lists the server's flags together with this browser's older ones", async () => {
    const local = repository()
    await local.plant('나', '예전 깃발')
    const server = remoteFlag('server-1', '2027-01-01T00:00:00Z')
    const { fetch } = fakeFetch(() => respond(200, { flags: [server] }))
    const list = await createSharedFlagRepository({ fetch, local }).list()
    expect(list.map((flag) => flag.message)).toEqual(['server-1', '예전 깃발', BUILT_IN_FLAGS[0]?.message])
    expect(list[1]?.local).toBe(true)
    expect(list[0]?.local).toBeUndefined()
  })

  it("still shows this browser's flags when the server cannot be reached", async () => {
    const local = repository()
    await local.plant('나', '혼자 꽂은 깃발')
    const { fetch } = fakeFetch(() => Promise.reject(new Error('offline')))
    const list = await createSharedFlagRepository({ fetch, local }).list()
    expect(list.map((flag) => flag.message)).toEqual(['혼자 꽂은 깃발', BUILT_IN_FLAGS[0]?.message])
  })

  it('plants on the server and hands back what the server kept', async () => {
    const storage = memoryStorage()
    const kept = remoteFlag('kept', '2027-01-01T00:00:00Z')
    const { fetch, calls } = fakeFetch(() => respond(201, { flag: kept }))
    const flag = await createSharedFlagRepository({ fetch, local: repository(storage) }).plant('별지기', '다녀감')
    expect(flag).toEqual(kept)
    expect(calls[0]?.method).toBe('POST')
    expect(JSON.parse(String(calls[0]?.body))).toEqual({ nickname: '별지기', message: '다녀감' })
    expect(storage.data.size).toBe(0)
  })

  it('keeps the flag in this browser when the server is down, rather than losing it', async () => {
    for (const answer of [() => Promise.reject(new Error('offline')), () => respond(503, {})]) {
      const { fetch } = fakeFetch(answer)
      const flag = await createSharedFlagRepository({ fetch, local: repository() }).plant('별지기', '다녀감')
      expect(flag.local).toBe(true)
      expect(flag.message).toBe('다녀감')
    }
  })

  it('says why the server refused', async () => {
    const busy = createSharedFlagRepository({ fetch: fakeFetch(() => respond(429, {})).fetch, local: repository() })
    await expect(busy.plant('별지기', '또')).rejects.toEqual(new PlantError('busy'))
    const invalid = createSharedFlagRepository({ fetch: fakeFetch(() => respond(400, {})).fetch, local: repository() })
    await expect(invalid.plant('별지기', '또')).rejects.toEqual(new PlantError('invalid'))
  })
})

describe('formatPlantedAt', () => {
  it('formats in local time and tolerates bad input', () => {
    expect(formatPlantedAt(new Date(2026, 11, 1, 14, 5).toISOString())).toBe('2026년 12월 1일 14시 5분')
    expect(formatPlantedAt('not a date')).toBe('')
  })
})
