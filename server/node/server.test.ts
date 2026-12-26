import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { request, type IncomingHttpHeaders } from 'node:http'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { brotliDecompressSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FLAGS_ENDPOINT } from '../../src/lib/flags.ts'
import { PING, PONG, ROOM_ENDPOINT, type ServerMessage } from '../../src/realtime/protocol.ts'
import { PLANT_BURST } from '../core/flag-field.ts'
import { VISITOR_SOCKETS } from '../core/room.ts'
import { isVulnerable, readConfig, type Config } from './config.ts'
import { TownServer, VISITOR_SHARE } from './server.ts'
import { parseHeaderRules } from './static-files.ts'

const PAGE = '<!doctype html><title>별 보러 가자</title>'
const SCRIPT = `console.log("${'별'.repeat(500)}")`

let folder: string
let config: Config
let server: TownServer
let origin: string

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'town-'))
  const siteFolder = join(folder, 'site')
  mkdirSync(join(siteFolder, 'assets'), { recursive: true })
  writeFileSync(join(siteFolder, 'index.html'), PAGE)
  writeFileSync(join(siteFolder, '_headers'), '# A comment.\n/*\n  X-Frame-Options: DENY\n')
  writeFileSync(join(siteFolder, 'assets/index-abc123.js'), SCRIPT)
  writeFileSync(join(siteFolder, 'assets/moon.webp'), 'picture')
  writeFileSync(join(folder, 'secret.txt'), 'secret')
  config = { host: '127.0.0.1', port: 0, siteFolder, databaseFile: join(folder, 'data/town.sqlite'), publicHost: null, clientIpHeader: null }
  await start()
})
afterEach(async () => {
  await server.close()
  rmSync(folder, { recursive: true })
})

async function start(changes: Partial<Config> = {}): Promise<void> {
  server = new TownServer({ ...config, ...changes })
  origin = await server.listen()
}

/** Plain requests, sent as they are: `fetch` would tidy up the path and unpack the answer. */
function ask(path: string, { method = 'GET', headers = {} }: { method?: string; headers?: Record<string, string> } = {}) {
  return new Promise<{ status?: number; headers: IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
    const outgoing = request(origin, { path, method, headers }, (response) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }))
    })
    outgoing.on('upgrade', (response, socket) => {
      socket.destroy()
      resolve({ status: response.statusCode, headers: response.headers, body: Buffer.alloc(0) })
    })
    outgoing.on('error', reject)
    outgoing.end()
  })
}

/** What a browser asks for a WebSocket with. */
const upgrade = { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==' }

/** Headers of a request with a body of two bytes. The server says `100 Continue` as soon as it has seen them. */
const unfinished = { 'Content-Length': '2', Expect: '100-continue' }

/** A request the way it goes over the line. */
const written = (request: string, headers: Record<string, string>, body = '') =>
  `${request} HTTP/1.1\r\nHost: ${new URL(origin).host}\r\n${Object.entries(headers).map((each) => `${each.join(': ')}\r\n`).join('')}\r\n${body}`

/** A connection to say things on that no browser would. What comes back is in `heard`. */
async function dial(options: { allowHalfOpen?: boolean } = {}) {
  const socket = connect({ port: Number(new URL(origin).port), host: '127.0.0.1', ...options })
  const line = { socket, heard: '', ended: false, say: (text: string) => socket.write(text) }
  socket.on('data', (data) => (line.heard += data.toString()))
  socket.on('close', () => (line.ended = true))
  // Being hung up on is what some of these are for.
  socket.on('error', () => {})
  await new Promise((resolve) => socket.once('connect', resolve).once('close', resolve))
  return line
}

const plant = (headers: Record<string, string> = {}) =>
  fetch(origin + FLAGS_ENDPOINT, { method: 'POST', headers, body: JSON.stringify({ nickname: '별지기', message: '다녀감' }) }).then((response) => response.status)

/** A browser tab that has come in. */
async function enter(nickname: string) {
  const socket = new WebSocket(`${origin.replace('http', 'ws')}${ROOM_ENDPOINT}`)
  const heard: ServerMessage[] = []
  let pongs = 0
  let closed: number | null = null
  socket.addEventListener('message', (event) => (event.data === PONG ? pongs++ : heard.push(JSON.parse(String(event.data)) as ServerMessage)))
  socket.addEventListener('close', (event) => (closed = event.code))
  await new Promise((resolve) => socket.addEventListener('open', resolve))
  const say = (message: object) => socket.send(message instanceof Uint8Array ? message : JSON.stringify(message))
  say({ t: 'hello', nickname, scarf: 'green', hat: 'crown', p: [0, 3, 0], r: 0 })
  const all = <T extends ServerMessage['t']>(t: T) => heard.filter((message): message is Extract<ServerMessage, { t: T }> => message.t === t)
  await vi.waitFor(() => expect(all('welcome')).toHaveLength(1))
  /** Sends a heartbeat and waits for the answer. */
  const ping = async () => {
    const before = pongs
    socket.send(PING)
    await vi.waitFor(() => expect(pongs).toBe(before + 1))
  }
  return { say, all, ping, leave: () => socket.close(), closed: () => closed }
}

describe('the site', () => {
  it('is served with the headers it has on Cloudflare', async () => {
    const page = await ask('/')
    expect(page.status).toBe(200)
    expect(page.body.toString()).toBe(PAGE)
    expect(page.headers).toMatchObject({ 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY', 'cache-control': 'public, max-age=0, must-revalidate' })
    const picture = await ask('/assets/moon.webp')
    expect(picture.headers).toMatchObject({ 'content-type': 'image/webp', 'x-frame-options': 'DENY', 'cache-control': 'public, max-age=31536000, immutable' })
  })

  it('answers with the page wherever the router has one, and says so when a file is missing', async () => {
    expect((await ask('/world')).body.toString()).toBe(PAGE)
    expect((await ask('/assets/index-old.js')).status).toBe(404)
  })

  it('sends a file again only if it has changed', async () => {
    const { headers } = await ask('/')
    const again = await ask('/', { headers: { 'If-None-Match': headers.etag ?? '' } })
    expect(again.status).toBe(304)
    expect(again.body).toHaveLength(0)
    expect((await ask('/', { headers: { 'If-None-Match': 'W/"another"' } })).status).toBe(200)
    expect((await ask('/assets/moon.webp')).headers.etag).not.toBe(headers.etag)
  })

  it('sends text compressed to whoever can read that', async () => {
    const packed = await ask('/assets/index-abc123.js', { headers: { 'Accept-Encoding': 'gzip, br' } })
    expect(packed.headers).toMatchObject({ 'content-encoding': 'br', vary: 'Accept-Encoding' })
    expect(packed.body.length).toBeLessThan(200)
    expect(brotliDecompressSync(packed.body).toString()).toBe(SCRIPT)
    expect((await ask('/assets/index-abc123.js')).body.toString()).toBe(SCRIPT)
  })

  it('answers HEAD without the content', async () => {
    const answer = await ask('/', { method: 'HEAD' })
    expect(answer.headers['content-length']).toBe(String(Buffer.byteLength(PAGE)))
    expect(answer.body).toHaveLength(0)
  })

  it('gives out nothing but the site', async () => {
    for (const path of ['/_headers', '/../secret.txt', '/assets/../../secret.txt', '/..%2fsecret.txt', '//', '/%', '/\\..\\secret.txt']) {
      const { body } = await ask(path)
      expect([PAGE, 'Not found', '']).toContain(body.toString())
    }
    for (const method of ['POST', 'PUT', 'DELETE', 'TRACE']) expect((await ask('/', { method })).status).toBe(405)
  })
})

describe('parseHeaderRules', () => {
  it('reads the rule for every file, and refuses to skip any other', () => {
    expect(parseHeaderRules('# Comment\n/*\n  # Another\n  A: 1\n  B-C: x: y\n')).toEqual({ A: '1', 'B-C': 'x: y' })
    expect(() => parseHeaderRules('/*\n  A: 1\n/assets/*\n  B: 2\n')).toThrow('/assets/*')
  })
})

describe('the API', () => {
  it('opens the room to WebSockets from its own pages, and nothing else', async () => {
    expect((await ask(ROOM_ENDPOINT)).status).toBe(426)
    expect((await ask('/api/nope')).status).toBe(404)
    expect((await ask(ROOM_ENDPOINT, { headers: upgrade })).status).toBe(101)
    expect((await ask(ROOM_ENDPOINT, { headers: { ...upgrade, Origin: origin } })).status).toBe(101)
    expect((await ask(ROOM_ENDPOINT, { headers: { ...upgrade, Origin: 'https://example.com' } })).status).toBe(403)
  })

  it('gives the page to whoever offers to switch to some other protocol, or somewhere else', async () => {
    expect((await ask('/', { headers: { Connection: 'Upgrade, HTTP2-Settings', Upgrade: 'h2c', 'HTTP2-Settings': 'AAMAAABkAAQAAP__' } })).body.toString()).toBe(PAGE)
    expect((await ask('/world', { headers: upgrade })).body.toString()).toBe(PAGE)
  })

  it('goes by the public host, when it has been told one', async () => {
    await server.close()
    await start({ publicHost: 'town.example' })
    expect((await ask(ROOM_ENDPOINT, { headers: { ...upgrade, Origin: 'https://town.example' } })).status).toBe(101)
    expect((await ask(ROOM_ENDPOINT, { headers: { ...upgrade, Origin: origin } })).status).toBe(403)
  })

  it('does not believe a visitor who claims to be somebody else, but warns that there may be a proxy', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (let i = 0; i < PLANT_BURST; i++) expect(await plant({ 'X-Forwarded-For': `203.0.113.${i}` })).toBe(201)
    expect(await plant({ 'X-Forwarded-For': '203.0.113.99' })).toBe(429)
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })

  it('believes the proxy it has been told about, and of a list only what that proxy added', async () => {
    await server.close()
    await start({ clientIpHeader: 'x-forwarded-for' })
    for (let i = 0; i < PLANT_BURST; i++) expect(await plant({ 'X-Forwarded-For': `${i}.${i}.${i}.${i}, 203.0.113.1` })).toBe(201)
    expect(await plant({ 'X-Forwarded-For': '9.9.9.9, 203.0.113.1' })).toBe(429)
    expect(await plant({ 'X-Forwarded-For': '203.0.113.2' })).toBe(201)
  })

  it('says so when that proxy names nobody', async () => {
    await server.close()
    await start({ clientIpHeader: 'x-real-ip' })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (let i = 0; i < 3; i++) await plant()
    expect(warn).toHaveBeenCalledOnce()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"x-real-ip"'))
    warn.mockRestore()
  })
})

describe('the room', () => {
  it('tells everyone who comes, what they say and when they go', async () => {
    const [here, other] = [await enter('여기'), await enter('저기')]
    await vi.waitFor(() => expect(here.all('join')).toMatchObject([{ peer: { nickname: '저기' } }]))
    other.say({ t: 'chat', text: '안녕' })
    await vi.waitFor(() => expect(here.all('chat')).toMatchObject([{ line: { nickname: '저기', text: '안녕' } }]))
    other.leave()
    await vi.waitFor(() => expect(here.all('leave')).toEqual([{ t: 'leave', id: other.all('welcome')[0]?.id }]))
  })
})

describe('what one visitor can take up', () => {
  /** One after the other: a machine lets only so many wait at the door at once. */
  async function dialTimes(count: number) {
    const lines: Awaited<ReturnType<typeof dial>>[] = []
    while (lines.length < count) lines.push(await dial())
    return lines
  }

  it('is so many WebSockets, which come free again when they end', async () => {
    const lines = await dialTimes(VISITOR_SOCKETS)
    for (const line of lines) line.say(written(`GET ${ROOM_ENDPOINT}`, upgrade))
    await vi.waitFor(() => expect(lines.every(({ heard }) => heard.startsWith('HTTP/1.1 101'))).toBe(true))
    expect((await ask(ROOM_ENDPOINT, { headers: upgrade })).status).toBe(429)
    for (const { socket } of lines) socket.destroy()
    await vi.waitFor(async () => expect((await ask(ROOM_ENDPOINT, { headers: upgrade })).status).toBe(101))
  })

  it('is so many connections, used or not', async () => {
    const lines = await dialTimes(VISITOR_SHARE)
    const oneMore = await dial()
    await vi.waitFor(() => expect(oneMore.ended).toBe(true))
    expect(lines.some(({ ended }) => ended)).toBe(false)
    lines[0]?.socket.destroy()
    await vi.waitFor(async () => expect((await ask('/')).status).toBe(200))
    for (const { socket } of lines) socket.destroy()
  })

  it('is so many requests at a time behind a proxy, while other visitors go on as before', async () => {
    await server.close()
    await start({ clientIpHeader: 'x-forwarded-for' })
    const lines = await dialTimes(VISITOR_SHARE)
    // Each promises more than it sends, and so keeps its request open.
    for (const line of lines) line.say(written(`POST ${FLAGS_ENDPOINT}`, { ...unfinished, 'X-Forwarded-For': '203.0.113.1' }, '{'))
    await vi.waitFor(() => expect(lines.every(({ heard }) => heard !== '')).toBe(true))
    expect((await ask('/', { headers: { 'X-Forwarded-For': '203.0.113.1' } })).status).toBe(429)
    expect((await ask('/', { headers: { 'X-Forwarded-For': '203.0.113.2' } })).status).toBe(200)
    for (const { socket } of lines) socket.destroy()
    await vi.waitFor(async () => expect((await ask('/', { headers: { 'X-Forwarded-For': '203.0.113.1' } })).status).toBe(200))
  })
})

describe('visitors who misbehave', () => {
  it('do no harm by hanging up in the middle of being refused', async () => {
    const lines = await Promise.all(Array.from({ length: 100 }, () => dial()))
    for (const line of lines) {
      line.say(written(`GET ${ROOM_ENDPOINT}`, { ...upgrade, Origin: 'https://example.com' }))
      line.socket.resetAndDestroy()
    }
    await vi.waitFor(() => expect(lines.every(({ ended }) => ended)).toBe(true))
    expect((await ask('/')).status).toBe(200)
  })

  it('cannot stay on the line after being refused', async () => {
    const line = await dial({ allowHalfOpen: true })
    line.say(written(`GET ${ROOM_ENDPOINT}`, { ...upgrade, Origin: 'https://example.com' }))
    await vi.waitFor(() => expect(line.heard).toContain('HTTP/1.1 403'))
    await vi.waitFor(() => {
      line.say('Please?')
      expect(line.ended).toBe(true)
    })
  })

  it('are sent away when they send anything but text', async () => {
    const tab = await enter('여기')
    tab.say(new Uint8Array(1))
    await vi.waitFor(() => expect(tab.closed()).toBe(1003))
  })

  it('do no harm by sending something that is not a WebSocket message', async () => {
    const line = await dial()
    line.say(written(`GET ${ROOM_ENDPOINT}`, upgrade))
    await vi.waitFor(() => expect(line.heard).toContain('HTTP/1.1 101'))
    line.say('What is this?')
    await vi.waitFor(() => expect(line.ended).toBe(true))
    expect((await ask('/')).status).toBe(200)
  })

  it('lose their place after a while without a word, while those with a heartbeat keep theirs', async () => {
    await server.close()
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    try {
      await start()
      const [here, gone] = [await enter('여기'), await enter('저기')]
      for (let seconds = 0; seconds < 200; seconds += 20) {
        await here.ping()
        vi.advanceTimersByTime(20_000)
      }
      await vi.waitFor(() => expect(gone.closed()).toBe(1001))
      expect(here.all('leave')).toHaveLength(1)
      await here.ping()
      expect(here.closed()).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('a restart', () => {
  it('sends everyone home, and keeps the flags and the last lines', async () => {
    const [a, b] = [await enter('첫째'), await enter('둘째')]
    a.say({ t: 'chat', text: '곧 다시 만나요' })
    await vi.waitFor(() => expect(b.all('chat')).toHaveLength(1))
    expect(await plant()).toBe(201)
    await server.close()
    await vi.waitFor(() => expect([a.closed(), b.closed()]).toEqual([1001, 1001]))
    expect(b.all('leave')).toEqual([])

    await start()
    const back = await enter('첫째')
    expect(back.all('welcome')[0]).toMatchObject({ nickname: '첫째', peers: [], history: [{ nickname: '첫째', text: '곧 다시 만나요' }] })
    expect(await (await fetch(origin + FLAGS_ENDPOINT)).json()).toMatchObject({ flags: [{ message: '다녀감' }] })
  })
})

describe('closing', () => {
  it('keeps a line that is said while everyone is being sent home', async () => {
    const a = await enter('첫째')
    const closing = server.close()
    a.say({ t: 'chat', text: '잠깐만요' })
    await closing
    await start()
    expect((await enter('둘째')).all('welcome')[0]?.history).toMatchObject([{ text: '잠깐만요' }])
  })

  it('answers what was still being asked, but lets nobody in any more', async () => {
    const [asking, coming] = [await dial(), await dial()]
    asking.say(written(`POST ${FLAGS_ENDPOINT}`, unfinished, '{'))
    await vi.waitFor(() => expect(asking.heard).toContain('HTTP/1.1 100'))
    // Somebody who has only just begun to ask for the room when the server is stopped.
    const request = written(`GET ${ROOM_ENDPOINT}`, upgrade)
    coming.say(request.slice(0, 20))
    await ask('/')
    const closing = server.close()
    asking.say('}')
    coming.say(request.slice(20))
    await closing
    await vi.waitFor(() => expect([asking.ended, coming.ended]).toEqual([true, true]))
    expect(asking.heard).toMatch(/HTTP\/1.1 400 .*\r\nConnection: close\r\n/)
    expect(coming.heard).toContain('HTTP/1.1 503')
    // Asking again is no problem, and no work.
    expect(server.close()).toBe(server.close())
  })
})

describe('isVulnerable', () => {
  it('knows which versions of Node must not read JSON from strangers', () => {
    expect(['26.0.0', '26.13.1', '26.15.0'].map(isVulnerable)).toEqual([true, true, true])
    expect(['24.12.0', '26.15.1', '26.16.0', '28.0.0'].map(isVulnerable)).toEqual([false, false, false, false])
  })
})

describe('readConfig', () => {
  it('stays on this machine unless told otherwise', () => {
    expect(readConfig({})).toMatchObject({ host: '127.0.0.1', port: 8080, publicHost: null, clientIpHeader: null })
    expect(readConfig({ HOST: '0.0.0.0', PORT: '80', CLIENT_IP_HEADER: 'CF-Connecting-IP' })).toMatchObject({ host: '0.0.0.0', port: 80, clientIpHeader: 'cf-connecting-ip' })
  })

  it('takes an empty setting for one that is not there', () => {
    expect(readConfig({ HOST: '', PORT: '', SITE_FOLDER: '', DATABASE_FILE: '', PUBLIC_HOST: '', CLIENT_IP_HEADER: '' })).toEqual(readConfig({}))
  })

  it('makes no file for a database in memory', () => {
    expect(readConfig({ DATABASE_FILE: ':memory:' }).databaseFile).toBe(':memory:')
  })

  it('says so when the port makes no sense', () => {
    expect(() => readConfig({ PORT: 'http' })).toThrow('PORT')
  })
})
