import { beforeEach, describe, expect, it } from 'vitest'
import type { PlantRequest } from '../../src/lib/flags.ts'
import { answerFlags, isForeign, type Flags } from './api.ts'
import type { PlantOutcome } from './flag-field.ts'

const HOST = 'town.example'
const flag = { id: '1', nickname: '별지기', message: '다녀감', plantedAt: '2026-12-26T12:00:00.000Z' }

let outcome: PlantOutcome
let planted: [string, PlantRequest][]
const flags: Flags = {
  list: () => [flag],
  plant: (address, plant) => {
    planted.push([address, plant])
    return Promise.resolve(outcome)
  },
}
beforeEach(() => {
  outcome = { flag }
  planted = []
})

const ask = (init: RequestInit & { duplex?: 'half' } = {}) => answerFlags(new Request(`https://${HOST}/api/flags`, init), { flags, host: HOST, address: 'somebody' })
const post = (body: RequestInit['body'], headers: Record<string, string> = {}) => ask({ method: 'POST', body, headers, duplex: 'half' })
const good = JSON.stringify({ nickname: ' 별지기 ', message: '다녀감' })

describe('answerFlags', () => {
  it('hands out the flags', async () => {
    const response = await ask()
    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.json()).toEqual({ flags: [flag] })
  })

  it('plants a tidied flag for whoever asked', async () => {
    const response = await post(good, { Origin: `https://${HOST}` })
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ flag })
    expect(planted).toEqual([['somebody', { nickname: '별지기', message: '다녀감' }]])
  })

  it('refuses pages on other sites, bad requests and anything but GET and POST, without asking the field', async () => {
    expect((await post(good, { Origin: 'https://example.com' })).status).toBe(403)
    expect((await post('not json')).status).toBe(400)
    expect((await post(null)).status).toBe(400)
    expect((await post(JSON.stringify({ nickname: '별지기', message: '가'.repeat(41) }))).status).toBe(400)
    expect((await ask({ method: 'DELETE' })).status).toBe(405)
    expect(planted).toEqual([])
  })

  it('refuses a body that is too long, whether it says so or not', async () => {
    const long = JSON.stringify({ nickname: '별지기', message: 'x'.repeat(2000) })
    expect((await post(long, { 'Content-Length': String(long.length) })).status).toBe(413)
    // An endless one is not read to the end.
    let pulled = 0
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++
        controller.enqueue(new Uint8Array(512))
      },
    })
    expect((await post(endless)).status).toBe(413)
    expect(pulled).toBeLessThan(10)
    expect(planted).toEqual([])
  })

  it('tells a visitor who has planted enough from a field that has', async () => {
    outcome = { refused: 'visitor' }
    expect((await post(good)).status).toBe(429)
    outcome = { refused: 'field' }
    const busy = await post(good)
    expect(busy.status).toBe(503)
    expect(busy.headers.get('Retry-After')).toBe('600')
  })
})

describe('isForeign', () => {
  it('lets through this site and programs that send no Origin, and nobody else', () => {
    expect(isForeign(`https://${HOST}`, HOST)).toBe(false)
    expect(isForeign(null, HOST)).toBe(false)
    expect(isForeign(undefined, HOST)).toBe(false)
    expect(isForeign('http://localhost:8080', 'localhost:8080')).toBe(false)
    expect(isForeign('http://localhost:5173', 'localhost:8080')).toBe(true)
    expect(isForeign(`https://${HOST}.evil.example`, HOST)).toBe(true)
    expect(isForeign('null', HOST)).toBe(true)
    expect(isForeign('https://example.com', HOST)).toBe(true)
  })
})
