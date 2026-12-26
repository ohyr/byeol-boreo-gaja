import { DurableObject } from 'cloudflare:workers'
import { PING, PONG } from '../../src/realtime/protocol.ts'
import { ChatHistory } from '../core/chat-history.ts'
import { BACKLOG_MAX_BYTES, encode, Room, VISITOR_SOCKETS, type Effect, type Seat } from '../core/room.ts'
import type { Env } from './env.ts'
import { sqlOf, visitorOf } from './platform.ts'

/** What is stored on a socket: its seat, and which deploy wrote that down. */
interface Attachment {
  version: string
  seat: Seat
}

/**
 * The town everybody walks around in: one Durable Object holding every connection. What happens in
 * the room is decided by the shared rules (server/core/room.ts); this class connects them to
 * Cloudflare's sockets and storage.
 *
 * It uses the hibernating WebSocket API, so an idle room (people standing around, nobody typing)
 * is unloaded from memory while the connections stay open, and costs nothing until someone moves.
 * (Unless there is somebody who has stopped taking in what they are sent: that keeps it loaded.)
 * What the room knows about a connection is therefore also stored on its socket (the attachment),
 * and the room is put together again from those when it wakes up.
 */
export class WorldRoom extends DurableObject<Env> {
  private readonly history: ChatHistory
  private readonly room: Room<WebSocket>

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    const sql = sqlOf(ctx.storage)
    // Until December 2026 every line was a row of its own. None is shown for longer than a day, so
    // the old table goes without being converted.
    sql('DROP TABLE IF EXISTS chat')
    this.history = new ChatHistory(sql)
    this.room = new Room({ history: this.history.load() })
    for (const socket of ctx.getWebSockets()) this.recall(socket)
    // Heartbeats are answered by the runtime itself, without waking this object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG))
  }

  override fetch(request: Request): Response {
    const address = visitorOf(request)
    // The runtime still counts sockets the room has closed but whose other end never answered, and
    // it holds only so many. So one visitor's are counted here, before another is accepted.
    if (this.ctx.getWebSockets(address).length >= VISITOR_SOCKETS) return new Response('Too many connections', { status: 429 })

    const now = Date.now()
    // Done when someone comes rather than on a timer, because a timer would keep the object awake.
    this.run(this.room.sweep(now, (socket) => this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime()))
    const pair = new WebSocketPair()
    const client = pair[0]
    const server = pair[1]
    this.ctx.acceptWebSocket(server, [address])
    this.room.connect(server, address, now)
    this.note(server)
    return new Response(null, { status: 101, webSocket: client })
  }

  override webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): void {
    this.run(this.room.receive(socket, typeof raw === 'string' ? raw : null, Date.now()))
    this.note(socket)
  }

  override webSocketClose(socket: WebSocket, code: number, reason: string): void {
    this.forget(socket)
    // Answer the browser's close frame, with the same code where the protocol allows it to be sent.
    // The runtime does not do that by itself for sockets that can hibernate.
    const sendable = code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)
    attempt(() => (sendable ? socket.close(code, reason) : socket.close()))
  }

  override webSocketError(socket: WebSocket): void {
    this.forget(socket)
    attempt(() => socket.close(1011, 'connection error'))
  }

  /** Does what the room asks for. */
  private run(effects: Effect<WebSocket>[]): void {
    for (const effect of effects) {
      if (effect.type === 'send') {
        const data = encode(effect.message)
        for (const socket of effect.to) {
          if (socket.bufferedAmount > BACKLOG_MAX_BYTES) {
            this.run(this.room.leave(socket))
            this.dismiss(socket, 1008, 'too far behind')
          } else {
            // A connection that died without saying so throws; its close or error event tidies up.
            attempt(() => socket.send(data))
          }
        }
      } else if (effect.type === 'close') {
        this.dismiss(effect.connection, effect.code, effect.reason)
      } else {
        this.history.saveSoon(effect.lines)
      }
    }
  }

  /** Closes a connection the room has let go of. */
  private dismiss(socket: WebSocket, code: number, reason: string): void {
    // Forgotten on the socket too, so one that goes on talking is not taken back in (see `recall`).
    attempt(() => socket.serializeAttachment(null))
    attempt(() => socket.close(code, reason))
  }

  /** Stores what the room knows about a connection on its socket: the copy that outlives the memory. */
  private note(socket: WebSocket): void {
    const seat = this.room.seatOf(socket)
    if (seat) attempt(() => socket.serializeAttachment({ version: this.env.VERSION.id, seat } satisfies Attachment))
  }

  /** The other way round: puts a connection back into a room that has just woken up. */
  private recall(socket: WebSocket): void {
    const noted = socket.deserializeAttachment() as Attachment | null
    if (!noted || this.room.seatOf(socket)) return
    if (noted.version === this.env.VERSION.id) this.room.restore(socket, noted.seat)
    // When a deploy finds the room asleep, its connections stay open and wake up in the new code. That
    // must not go by what other code wrote down. Closed, their browsers come back in by themselves.
    else this.dismiss(socket, 1012, 'server updated')
  }

  /** A connection is gone. */
  private forget(socket: WebSocket): void {
    // The room may have woken up to hear about this, and nothing promises that a socket which has
    // just closed was still among `getWebSockets()` then. Its leaving has to be told either way.
    this.recall(socket)
    this.run(this.room.leave(socket))
    attempt(() => socket.serializeAttachment(null))
  }
}

/** For calls on a socket that may turn out to be closed already, which is fine. */
function attempt(call: () => void): void {
  try {
    call()
  } catch {
    // Already closed.
  }
}
