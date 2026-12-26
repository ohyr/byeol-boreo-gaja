// The part of the API that is plain HTTP. It speaks the web's own Request and Response, which both
// Cloudflare and Node have, so both servers answer the same way.

import { parsePlantRequest, type Flag, type PlantRequest } from '../../src/lib/flags.ts'
import { PLANT_WINDOW_MS, type PlantOutcome } from './flag-field.ts'

/** Largest flag request worth reading: a nickname and a 40-character message fit many times over. */
const BODY_MAX_BYTES = 1024

/** `FlagField`, or something that stands for one in another process. */
export interface Flags {
  list(): Flag[] | Promise<Flag[]>
  plant(address: string, plant: PlantRequest): Promise<PlantOutcome>
}

interface FlagsContext {
  flags: Flags
  /** The host the site is reached at, for telling its own pages from other sites'. */
  host: string
  /** Whose request it is (see `addressKey`). */
  address: string
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  })

/**
 * Whether a request comes from a page on another site: someone borrowing the room, or planting
 * flags, from their own app. Programs that are not browsers send no Origin and are let through.
 */
export function isForeign(origin: string | null | undefined, host: string): boolean {
  if (!origin) return false
  try {
    return new URL(origin).host !== host
  } catch {
    return true
  }
}

/** Answers FLAGS_ENDPOINT: GET hands out the newest flags, POST plants one. */
export async function answerFlags(request: Request, { flags, host, address }: FlagsContext): Promise<Response> {
  if (request.method === 'GET') return json({ flags: await flags.list() })
  if (request.method !== 'POST') return json({ error: 'method' }, 405, { Allow: 'GET, POST' })
  if (isForeign(request.headers.get('Origin'), host)) return json({ error: 'forbidden' }, 403)

  // Read and checked before the field is asked anything, so a huge or slow body never holds it up.
  const text = await readBody(request, BODY_MAX_BYTES)
  if (text === null) return json({ error: 'invalid' }, 413)
  const plant = parsePlantRequest(parseJson(text))
  if (!plant) return json({ error: 'invalid' }, 400)

  const outcome = await flags.plant(address, plant)
  if ('flag' in outcome) return json({ flag: outcome.flag }, 201)
  // A visitor who has planted enough is asked to wait. When the whole field is busy the browser
  // keeps the flag itself, as it does when the server cannot be reached (src/lib/flags.ts).
  if (outcome.refused === 'visitor') return json({ error: 'busy' }, 429)
  return json({ error: 'field' }, 503, { 'Retry-After': String(PLANT_WINDOW_MS / 1000) })
}

/** A request body as text, or null if it is longer than `limit` bytes, or says it will be. */
async function readBody(request: Request, limit: number): Promise<string | null> {
  if (Number(request.headers.get('Content-Length') ?? 0) > limit) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel().catch(() => {})
      return null
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder().decode(bytes)
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
