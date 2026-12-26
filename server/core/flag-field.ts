import { FLAGS_SENT, SHARED_FLAG_LIMIT, type Flag, type PlantRequest } from '../../src/lib/flags.ts'
import { maskProfanity } from './profanity.ts'
import type { Sql } from './sql.ts'

/** Flags one visitor may plant in a window before being asked to wait. */
export const PLANT_BURST = 3
/** Flags the whole field takes in a window, from everyone together. */
export const FIELD_BURST = 10
export const PLANT_WINDOW_MS = 10 * 60 * 1000

/** A planted flag, or why there is none: this visitor has planted enough for now, or the whole field has. */
export type PlantOutcome = { flag: Flag } | { refused: 'visitor' | 'field' }

/**
 * The field of flags on the moon. It keeps the newest flags from everyone, so that people see each
 * other's, as in 2022.
 *
 * The rabbit's quiz is only checked in the browser, so anyone could plant without it. That is the
 * same trust the chat has: the message is checked and starred out like a chat line, one visitor can
 * plant only a few flags in a row, and the whole field takes only so many in ten minutes.
 *
 * Both limits are counted from storage. In memory they would start over whenever the server does,
 * and on Cloudflare the object behind this is unloaded after ten quiet seconds.
 */
export class FlagField {
  private readonly sql: Sql
  private readonly salt: string

  constructor(sql: Sql) {
    this.sql = sql
    sql(
      'CREATE TABLE IF NOT EXISTS flags (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, nickname TEXT NOT NULL, message TEXT NOT NULL, at INTEGER NOT NULL)',
    )
    // Who planted lately, for the limits. Rows go when the first flag after the window is planted.
    sql('CREATE TABLE IF NOT EXISTS plantings (visitor TEXT NOT NULL, at INTEGER NOT NULL)')
    sql('CREATE TABLE IF NOT EXISTS salt (value TEXT NOT NULL)')
    if (sql('SELECT value FROM salt').length === 0) sql('INSERT INTO salt (value) VALUES (?)', crypto.randomUUID())
    this.salt = sql<{ value: string }>('SELECT value FROM salt')[0]?.value ?? ''
  }

  /** The newest flags, newest first. */
  list(): Flag[] {
    return this.sql<{ id: string; nickname: string; message: string; at: number }>(
      'SELECT id, nickname, message, at FROM flags ORDER BY seq DESC LIMIT ?',
      FLAGS_SENT,
    ).map((row) => ({ id: row.id, nickname: row.nickname, message: row.message, plantedAt: new Date(row.at).toISOString() }))
  }

  /** Plants a flag for the visitor at `address` (see `addressKey`), if their share and the field's allow it. */
  async plant(address: string, plant: PlantRequest, now = Date.now()): Promise<PlantOutcome> {
    const visitor = await this.pseudonym(address)
    // From here on nothing is waited for, so requests that arrive together cannot all pass the check.
    this.sql('DELETE FROM plantings WHERE at <= ?', now - PLANT_WINDOW_MS)
    const recent = this.sql<{ visitor: string }>('SELECT visitor FROM plantings')
    if (recent.filter((planting) => planting.visitor === visitor).length >= PLANT_BURST) return { refused: 'visitor' }
    if (recent.length >= FIELD_BURST) return { refused: 'field' }

    const flag: Flag = {
      id: crypto.randomUUID(),
      nickname: maskProfanity(plant.nickname),
      message: maskProfanity(plant.message),
      plantedAt: new Date(now).toISOString(),
    }
    this.sql('INSERT INTO plantings (visitor, at) VALUES (?, ?)', visitor, now)
    this.sql('INSERT INTO flags (id, nickname, message, at) VALUES (?, ?, ?, ?)', flag.id, flag.nickname, flag.message, now)
    this.sql('DELETE FROM flags WHERE seq <= (SELECT MAX(seq) FROM flags) - ?', SHARED_FLAG_LIMIT)
    return { flag }
  }

  /**
   * What stands for an address in storage, so that none can be read there. That does not hide it
   * from someone who takes the whole file: the salt is in there too, and IPv4 addresses are few
   * enough to try them all.
   */
  private async pseudonym(address: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${this.salt} ${address}`))
    return Array.from(new Uint8Array(digest, 0, 12), (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
}
