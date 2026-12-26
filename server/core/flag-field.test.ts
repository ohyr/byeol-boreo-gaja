import { beforeEach, describe, expect, it } from 'vitest'
import { FLAGS_SENT, SHARED_FLAG_LIMIT } from '../../src/lib/flags.ts'
import { FIELD_BURST, FlagField, PLANT_BURST, PLANT_WINDOW_MS } from './flag-field.ts'
import { openDatabase } from '../node/database.ts'
import type { Sql } from './sql.ts'

const NOW = Date.parse('2026-12-26T12:00:00Z')
const plant = (message = '다녀감') => ({ nickname: '별지기', message })

let sql: Sql
let field: FlagField
beforeEach(() => {
  sql = openDatabase(':memory:').sql
  field = new FlagField(sql)
})

describe('FlagField', () => {
  it('keeps flags and hands them out newest first', async () => {
    const first = await field.plant('a', plant('첫 깃발'), NOW)
    await field.plant('b', plant('둘째 깃발'), NOW + 1000)
    expect(first).toMatchObject({ flag: { nickname: '별지기', message: '첫 깃발', plantedAt: '2026-12-26T12:00:00.000Z' } })
    expect(field.list().map((flag) => flag.message)).toEqual(['둘째 깃발', '첫 깃발'])
    expect(field.list()[1]).toEqual((first as { flag: unknown }).flag)
  })

  it('stars out rude names and messages', async () => {
    await field.plant('a', { nickname: '시발점', message: '존나 멀다' }, NOW)
    expect(field.list()[0]).toMatchObject({ nickname: '**점', message: '** 멀다' })
  })

  it('takes a few flags from one visitor, then asks them to wait', async () => {
    for (let i = 0; i < PLANT_BURST; i++) expect(await field.plant('a', plant(), NOW + i)).toHaveProperty('flag')
    expect(await field.plant('a', plant(), NOW + 1000)).toEqual({ refused: 'visitor' })
    expect(await field.plant('b', plant(), NOW + 1000)).toHaveProperty('flag')
    expect(await field.plant('a', plant(), NOW + PLANT_WINDOW_MS)).toHaveProperty('flag')
  })

  it('takes no more than its share from requests that arrive together', async () => {
    const outcomes = await Promise.all(Array.from({ length: 8 }, () => field.plant('a', plant(), NOW)))
    expect(outcomes.filter((outcome) => 'flag' in outcome)).toHaveLength(PLANT_BURST)
    expect(field.list()).toHaveLength(PLANT_BURST)
  })

  it('takes only so many flags from everyone together', async () => {
    for (let i = 0; i < FIELD_BURST; i++) expect(await field.plant(`v${i}`, plant(), NOW)).toHaveProperty('flag')
    expect(await field.plant('late', plant(), NOW + 1000)).toEqual({ refused: 'field' })
    expect(await field.plant('late', plant(), NOW + PLANT_WINDOW_MS)).toHaveProperty('flag')
  })

  it('goes on counting after a restart, so that waiting for one gains nothing', async () => {
    for (let i = 0; i < PLANT_BURST; i++) await field.plant('a', plant(), NOW)
    const restarted = new FlagField(sql)
    expect(await restarted.plant('a', plant(), NOW + 60_000)).toEqual({ refused: 'visitor' })
    expect(restarted.list()).toHaveLength(PLANT_BURST)
  })

  it('counts with something that means nothing anywhere else', async () => {
    const elsewhere = openDatabase(':memory:').sql
    await field.plant('203.0.113.9', plant(), NOW)
    await new FlagField(elsewhere).plant('203.0.113.9', plant(), NOW)
    const [here, there] = [sql, elsewhere].map((each) => each<{ visitor: string }>('SELECT visitor FROM plantings')[0]?.visitor)
    expect(here).toMatch(/^[0-9a-f]{24}$/)
    expect(here).not.toBe(there)
  })

  it('writes down no address, and drops what it counts with once the window has passed', async () => {
    await field.plant('203.0.113.9', plant(), NOW)
    const stored = () => JSON.stringify(['flags', 'plantings', 'salt'].map((table) => sql(`SELECT * FROM ${table}`)))
    expect(sql('SELECT * FROM plantings')).toHaveLength(1)
    expect(stored()).not.toContain('203.0.113.9')
    await field.plant('b', plant(), NOW + PLANT_WINDOW_MS)
    expect(sql('SELECT * FROM plantings')).toHaveLength(1)
  })

  it('sends only the newest flags and forgets the oldest', async () => {
    for (let i = 0; i < SHARED_FLAG_LIMIT + 5; i++) await field.plant(`v${i}`, plant(`${i}`), NOW + i * PLANT_WINDOW_MS)
    expect(field.list()).toHaveLength(FLAGS_SENT)
    expect(field.list()[0]?.message).toBe(`${SHARED_FLAG_LIMIT + 4}`)
    expect(sql<{ count: number }>('SELECT COUNT(*) AS count FROM flags')).toMatchObject([{ count: SHARED_FLAG_LIMIT }])
  })
})
