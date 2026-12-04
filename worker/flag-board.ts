import { DurableObject } from 'cloudflare:workers'
import { FLAGS_SENT, parsePlantRequest, SHARED_FLAG_LIMIT, type Flag } from '../src/lib/flags'
import { maskProfanity } from '../src/realtime/profanity'
import type { Env } from './env'

/** Flags one visitor may plant in a row before being asked to wait. */
const PLANT_BURST = 3
/** How long that wait is. */
const PLANT_WINDOW_MS = 10 * 60 * 1000
/** Largest request body worth reading: a nickname and a 40-character message fit many times over. */
const BODY_MAX_BYTES = 1024

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

/**
 * The field of flags on the moon: one Durable Object that keeps every visitor's flag, so everyone
 * sees everyone's, as in 2022.
 *
 * The rabbit's quiz is only checked in the browser, so anyone could plant without it. That is the
 * same trust the chat has; the message is checked and starred out like a chat line, and one
 * visitor can plant only a few flags in a row.
 */
export class FlagBoard extends DurableObject<Env> {
  /** When each visitor last planted, by address. Kept in memory only, never stored. */
  private readonly recent = new Map<string, number[]>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS flags (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, nickname TEXT NOT NULL, message TEXT NOT NULL, at INTEGER NOT NULL)',
    )
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.method === 'GET') return json({ flags: this.newest() })
    if (request.method !== 'POST') return json({ error: 'method' }, 405)

    const now = Date.now()
    const visitor = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const times = (this.recent.get(visitor) ?? []).filter((at) => now - at < PLANT_WINDOW_MS)
    if (times.length >= PLANT_BURST) return json({ error: 'busy' }, 429)

    const text = await request.text()
    if (new TextEncoder().encode(text).length > BODY_MAX_BYTES) return json({ error: 'invalid' }, 400)
    let body: unknown
    try {
      body = JSON.parse(text)
    } catch {
      return json({ error: 'invalid' }, 400)
    }
    const plant = parsePlantRequest(body)
    if (!plant) return json({ error: 'invalid' }, 400)

    const flag: Flag = {
      id: crypto.randomUUID(),
      nickname: maskProfanity(plant.nickname),
      message: maskProfanity(plant.message),
      plantedAt: new Date(now).toISOString(),
    }
    const sql = this.ctx.storage.sql
    sql.exec('INSERT INTO flags (id, nickname, message, at) VALUES (?, ?, ?, ?)', flag.id, flag.nickname, flag.message, now)
    sql.exec('DELETE FROM flags WHERE seq <= (SELECT MAX(seq) FROM flags) - ?', SHARED_FLAG_LIMIT)
    this.recent.set(visitor, [...times, now])
    return json({ flag }, 201)
  }

  /** The newest flags, newest first. */
  private newest(): Flag[] {
    return this.ctx.storage.sql
      .exec<{ id: string; nickname: string; message: string; at: number }>('SELECT id, nickname, message, at FROM flags ORDER BY seq DESC LIMIT ?', FLAGS_SENT)
      .toArray()
      .map((row) => ({ id: row.id, nickname: row.nickname, message: row.message, plantedAt: new Date(row.at).toISOString() }))
  }
}
