import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, type ServerOptions, type WebSocket } from 'ws'
import { ChatHistory } from '../core/chat-history.ts'
import { BACKLOG_MAX_BYTES, encode, Room, VISITOR_SOCKETS, type Effect } from '../core/room.ts'
import type { Sql } from '../core/sql.ts'
import { Tally } from './tally.ts'

/** How often silent connections are looked for. */
const SWEEP_EVERY_MS = 30_000

/** `closeTimeout` is an option of ws that its type definitions do not list yet. */
const SOCKET_OPTIONS: ServerOptions & { closeTimeout: number } = {
  noServer: true,
  clientTracking: false,
  // The room reads at most 1,024 characters, which are at most 3,072 bytes. Anything longer is
  // turned away while it is still coming in.
  maxPayload: 4096,
  // Messages are too short to gain from compression, and a small one can unpack to a huge one.
  perMessageDeflate: false,
  // A client that does not answer when it is closed is cut off after this long.
  closeTimeout: 3_000,
}

/**
 * The town everybody walks around in, in one Node process. What happens in the room is decided by
 * the shared rules (server/core/room.ts); this class connects them to real sockets.
 *
 * Unlike on Cloudflare the room is never unloaded, so nothing has to be stored on the connections,
 * and a timer looks for the silent ones.
 */
export class WorldRoom {
  private readonly history: ChatHistory
  private readonly room: Room<WebSocket>
  private readonly upgrader = new WebSocketServer(SOCKET_OPTIONS)
  private readonly sockets = new Set<WebSocket>()
  /** Sockets held for each visitor, the ones that are still being closed included. */
  private readonly held = new Tally()
  /** When anything last came in on a connection. */
  private readonly heard = new WeakMap<WebSocket, number>()
  private readonly sweeper: NodeJS.Timeout

  constructor(sql: Sql) {
    this.history = new ChatHistory(sql)
    this.room = new Room({ history: this.history.load() })
    this.sweeper = setInterval(() => this.run(this.room.sweep(Date.now(), (socket) => this.heard.get(socket))), SWEEP_EVERY_MS)
  }

  /** Whether another connection from this visitor may be opened. */
  hasSpaceFor(address: string): boolean {
    return this.held.of(address) < VISITOR_SOCKETS
  }

  /** Turns a request into a connection with the room. */
  admit(request: IncomingMessage, stream: Duplex, head: Buffer, address: string): void {
    this.upgrader.handleUpgrade(request, stream, head, (socket) => {
      this.sockets.add(socket)
      this.held.add(address)
      this.room.connect(socket, address, Date.now())

      socket.on('message', (data, isBinary) => {
        const now = Date.now()
        this.heard.set(socket, now)
        this.run(this.room.receive(socket, isBinary ? null : (data as Buffer).toString(), now))
      })
      // Something that is not a WebSocket message at all, or too long. ws closes the connection by itself.
      socket.on('error', () => this.run(this.room.leave(socket)))
      socket.on('close', () => {
        this.sockets.delete(socket)
        this.held.remove(address)
        this.run(this.room.leave(socket))
      })
    })
  }

  /** Sends everyone home and lets nobody in any more. Browsers come back by themselves once the server is up again. */
  close(): void {
    clearInterval(this.sweeper)
    this.upgrader.close()
    for (const socket of this.sockets) socket.close(1001, 'server is restarting')
  }

  /** Writes down the lines that are not saved yet. */
  save(): void {
    this.history.save()
  }

  /** Does what the room asks for. */
  private run(effects: Effect<WebSocket>[]): void {
    for (const effect of effects) {
      if (effect.type === 'send') {
        const data = encode(effect.message)
        for (const socket of effect.to) {
          // The others hear about it from its close event, and its browser comes back by itself.
          if (socket.bufferedAmount > BACKLOG_MAX_BYTES) socket.terminate()
          else socket.send(data)
        }
      } else if (effect.type === 'close') {
        effect.connection.close(effect.code, effect.reason)
      } else {
        this.history.saveSoon(effect.lines)
      }
    }
  }
}
