import { describe, expect, it } from 'vitest'
import { BUILT_IN_FLAGS, createLocalFlagRepository, FLAG_LIMIT, FLAG_MESSAGE_MAX_LENGTH, formatPlantedAt, isValidMessage } from './flags'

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
    storage,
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

describe('formatPlantedAt', () => {
  it('formats in local time and tolerates bad input', () => {
    expect(formatPlantedAt(new Date(2026, 11, 1, 14, 5).toISOString())).toBe('2026년 12월 1일 14시 5분')
    expect(formatPlantedAt('not a date')).toBe('')
  })
})
