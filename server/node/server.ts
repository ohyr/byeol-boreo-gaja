import { createServer, STATUS_CODES, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo, Socket } from 'node:net'
import type { Duplex } from 'node:stream'
import { FLAGS_ENDPOINT } from '../../src/lib/flags.ts'
import { ROOM_ENDPOINT } from '../../src/realtime/protocol.ts'
import { addressKey, UNKNOWN } from '../core/address.ts'
import { answerFlags, isForeign } from '../core/api.ts'
import { FlagField } from '../core/flag-field.ts'
import type { Config } from './config.ts'
import { openDatabase, type Database } from './database.ts'
import { StaticFiles, type Answer } from './static-files.ts'
import { Tally } from './tally.ts'
import { WorldRoom } from './world-room.ts'

/** Everything the site and the API are ever asked with. */
const METHODS = ['GET', 'HEAD', 'POST']
/** Headers proxies put a visitor's address in. */
const PROXY_HEADERS = ['cf-connecting-ip', 'x-forwarded-for', 'x-real-ip']
/** Connections of any kind, from everyone together. */
const CONNECTIONS_MAX = 2000
/** How many of them one visitor may take up. A browser needs a dozen; this leaves room for a whole school behind one address. */
export const VISITOR_SHARE = 200
/** How long a shutdown waits for connections to end by themselves. Five seconds is all some process managers (launchd) allow for all of it. */
const SHUTDOWN_PATIENCE_MS = 4_000

/**
 * The whole town in one Node process: the built site, the flags and the room, which on Cloudflare
 * are the asset store, a Worker and two Durable Objects. It speaks plain HTTP, and whatever is in
 * front of it (a tunnel or a reverse proxy) takes care of HTTPS.
 */
export class TownServer {
  private readonly config: Config
  private readonly site: StaticFiles
  private readonly database: Database
  private readonly flags: FlagField
  private readonly room: WorldRoom
  private readonly http: Server
  /**
   * What each visitor takes up: their connections, or, behind a proxy, to which all connections
   * belong, their requests that are still being answered.
   */
  private readonly taken = new Tally()
  private readonly warnings = new Set<string>()
  private ending: Promise<void> | null = null

  constructor(config: Config) {
    this.config = config
    this.site = new StaticFiles(config.siteFolder)
    this.database = openDatabase(config.databaseFile)
    this.flags = new FlagField(this.database.sql)
    this.room = new WorldRoom(this.database.sql)
    this.http = createServer({
      // Nothing a browser sends here takes long, so a request that trickles in is cut off early.
      headersTimeout: 10_000,
      requestTimeout: 20_000,
      connectionsCheckingInterval: 5_000,
      // Longer than the 90 seconds tunnels keep an idle connection for, so that they never send a
      // request down one that is just being closed.
      keepAliveTimeout: 95_000,
      // Everything else that offers to switch protocols (curl does, for HTTP/2) is an ordinary request.
      shouldUpgradeCallback: (request) => request.headers.upgrade?.toLowerCase() === 'websocket' && pathOf(request) === ROOM_ENDPOINT,
    })
    // Someone who asks for a file and then does not take it in is cut off after this long.
    this.http.timeout = 30_000
    this.http.maxConnections = CONNECTIONS_MAX
    this.http.on('drop', () => this.warn(`There are ${CONNECTIONS_MAX} connections. Everyone else is turned away.`))
    if (!config.clientIpHeader) {
      this.http.on('connection', (socket) => {
        if (!this.claim(addressKey(socket.remoteAddress), socket)) socket.destroy()
      })
    }
    this.http.on('request', (request, response) => void this.respond(request, response))
    this.http.on('upgrade', (request, stream, head) => this.upgrade(request, stream, head))
  }

  /** Starts listening, and says where. */
  listen(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.http.once('error', reject)
      this.http.listen(this.config.port, this.config.host, () => {
        const { address, family, port } = this.http.address() as AddressInfo
        resolve(`http://${family === 'IPv6' ? `[${address}]` : address}:${port}`)
      })
    })
  }

  /** Sends everyone home, saves what is not saved yet and stops, within seconds. Asking again changes nothing. */
  close(): Promise<void> {
    return (this.ending ??= this.end())
  }

  private async end(): Promise<void> {
    const ended = new Promise((resolve) => this.http.close(resolve))
    this.room.close()
    const patience = setTimeout(() => this.http.closeAllConnections(), SHUTDOWN_PATIENCE_MS)
    await ended
    clearTimeout(patience)
    // Not before now: until the last connection has ended, somebody may still be saying something.
    this.room.save()
    this.database.close()
  }

  private async respond(request: IncomingMessage, response: ServerResponse): Promise<void> {
    try {
      // Behind a proxy a visitor's share is counted here, because the connections are the proxy's.
      const welcome = !this.config.clientIpHeader || this.claim(this.visitorOf(request), response)
      const { status, headers, body } = welcome ? await this.answer(request) : { status: 429, headers: {} }
      // A body nobody wanted to read to the end (it was too long) is not worth waiting for. And a
      // server that is stopping has nothing more to say on this connection.
      if (this.ending || !request.complete) response.setHeader('Connection', 'close')
      response.writeHead(status, body === undefined ? headers : { ...headers, 'Content-Length': String(Buffer.byteLength(body)) })
      response.end(request.method === 'HEAD' ? undefined : body)
    } catch (error) {
      // The visitor hung up halfway: there is nobody left to answer.
      if (response.destroyed) return
      console.error(`${request.method} ${request.url} failed:`, error)
      if (!response.headersSent) response.writeHead(500)
      response.end()
    }
  }

  /** Counts something a visitor takes up, until it closes. False if they have had their share. */
  private claim(visitor: string, what: Socket | ServerResponse): boolean {
    if (this.taken.of(visitor) >= VISITOR_SHARE) return false
    this.taken.add(visitor)
    what.once('close', () => this.taken.remove(visitor))
    return true
  }

  private async answer(request: IncomingMessage): Promise<Answer> {
    if (!METHODS.includes(request.method ?? '')) return { status: 405, headers: { Allow: METHODS.join(', ') } }
    const path = pathOf(request)
    if (path === null) return { status: 400, headers: {} }
    if (path === FLAGS_ENDPOINT) {
      const { flags } = this
      const answer = await answerFlags(toWebRequest(request), { flags, host: this.hostOf(request), address: this.visitorOf(request) })
      return { status: answer.status, headers: Object.fromEntries(answer.headers), body: await answer.text() }
    }
    if (path === ROOM_ENDPOINT) return { status: 426, headers: { Upgrade: 'websocket' }, body: 'WebSocket only' }
    if (path.startsWith('/api/')) return { status: 404, headers: {}, body: 'Not found' }
    return this.site.answer(request.method, path, request.headers)
  }

  /** A request to open a WebSocket to the room. */
  private upgrade(request: IncomingMessage, stream: Duplex, head: Buffer): void {
    // From here on Node leaves this connection to us, errors included: unheard, one would end the process.
    stream.on('error', () => stream.destroy())
    const refuse = (status: number) => {
      // Without waiting for the visitor to hang up too, because one that never does would keep the connection.
      stream.once('finish', () => stream.destroy())
      stream.end(`HTTP/1.1 ${status} ${STATUS_CODES[status]}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
    }
    if (isForeign(request.headers.origin, this.hostOf(request))) return refuse(403)
    const address = this.visitorOf(request)
    if (!this.room.hasSpaceFor(address)) return refuse(429)
    this.room.admit(request, stream, head, address)
  }

  /** The host the visitor reached the site at. */
  private hostOf(request: IncomingMessage): string {
    return this.config.publicHost ?? request.headers.host ?? ''
  }

  /** Whose request this is. */
  private visitorOf(request: IncomingMessage): string {
    const { clientIpHeader } = this.config
    if (clientIpHeader) {
      // Proxies that add to a list put the address they saw at the end. What comes before that is
      // only what the visitor claims.
      const visitor = addressKey(String(request.headers[clientIpHeader] ?? '').split(',').at(-1))
      if (visitor === UNKNOWN) this.warn(`A request came without an address in "${clientIpHeader}" (see CLIENT_IP_HEADER). All visitors like that count as one.`)
      return visitor
    }
    const hint = PROXY_HEADERS.find((name) => name in request.headers)
    if (hint) this.warn(`Requests come with a "${hint}" header. If that is from a proxy in front, set CLIENT_IP_HEADER=${hint}: without it all visitors count as one.`)
    return addressKey(request.socket.remoteAddress)
  }

  /** Tells whoever runs the server about something, once. */
  private warn(message: string): void {
    if (this.warnings.has(message)) return
    this.warnings.add(message)
    console.warn(message)
  }
}

/** The path a request asks for, or null if it makes no sense. */
function pathOf(request: IncomingMessage): string | null {
  return URL.parse(request.url ?? '', 'http://localhost')?.pathname ?? null
}

/** A Node request as the web's own `Request`, which the shared code reads. */
function toWebRequest(request: IncomingMessage): Request {
  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers)) headers.set(name, String(value))
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
  // Giving up on the body must not close the connection, or the visitor would never hear why.
  const body = hasBody ? ReadableStream.from<Uint8Array>(request.iterator({ destroyOnReturn: false })) : null
  return new Request(`http://localhost${FLAGS_ENDPOINT}`, { method: request.method, headers, body, duplex: 'half' })
}
