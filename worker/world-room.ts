import { DurableObject } from 'cloudflare:workers'
import { maskProfanity } from '../src/realtime/profanity'
import { HISTORY_SIZE, parseClientMessage, ROOM_CAPACITY, type ChatLine, type PeerState, type ServerMessage } from '../src/realtime/protocol'
import { CHAT_RATE, fullBucket, MOVE_RATE, takeToken, type Bucket } from '../src/realtime/rate-limit'
import { uniqueNickname } from '../src/realtime/unique-name'

export interface Env {
  WORLD_ROOM: DurableObjectNamespace<WorldRoom>
}

/** Connections that have not introduced themselves yet are let in on top of the room's capacity. */
const WAITING_SLOTS = 8
/** A connection has this long to say hello before it is dropped to make room. */
const HELLO_TIMEOUT_MS = 15_000
/** Browsers send "ping" every 20 seconds (once a minute from a background tab); silence this long means the tab is gone. */
const SILENCE_TIMEOUT_MS = 150_000
/** Chat older than this is not shown to people who arrive. */
const HISTORY_MAX_AGE_MS = 6 * 60 * 60 * 1000

/** What the room knows about one connection. Stored on the socket itself so it survives hibernation. */
interface Seat {
  id: string
  /** When the connection was made. */
  since: number
  /** Null until the browser has said hello. */
  peer: PeerState | null
  /** The secret the tab said hello with, if any. Never sent to anyone. */
  key?: string
}

interface Limits {
  chat: Bucket
  move: Bucket
}

const encode = (message: ServerMessage) => JSON.stringify(message)

/**
 * The town everybody walks around in: one Durable Object that relays positions and chat between
 * the browsers connected to it.
 *
 * It uses the hibernating WebSocket API, so an idle room (people standing around, nobody typing)
 * is unloaded from memory while the connections stay open, and costs nothing until someone moves.
 */
export class WorldRoom extends DurableObject<Env> {
  /** Everyone connected. Rebuilt from the sockets' attachments when the object wakes up. */
  private readonly seats = new Map<WebSocket, Seat>()
  /** Rate limits. Forgotten on hibernation, which only happens after a quiet spell anyway. */
  private readonly limits = new Map<WebSocket, Limits>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    for (const socket of ctx.getWebSockets()) {
      const seat = socket.deserializeAttachment() as Seat | null
      if (seat) this.seats.set(socket, seat)
    }
    // Heartbeats are answered by the runtime itself, without waking this object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS chat (seq INTEGER PRIMARY KEY AUTOINCREMENT, peer TEXT NOT NULL, nickname TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)',
    )
  }

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket only', { status: 426 })

    const now = Date.now()
    this.sweep(now)
    const pair = new WebSocketPair()
    const client = pair[0]
    const server = pair[1]

    if (this.seats.size >= ROOM_CAPACITY + WAITING_SLOTS) {
      server.accept()
      server.send(encode({ t: 'full' }))
      server.close(1013, 'room is full')
      return new Response(null, { status: 101, webSocket: client })
    }

    this.ctx.acceptWebSocket(server)
    this.seat(server, { id: crypto.randomUUID().slice(0, 8), since: now, peer: null })
    return new Response(null, { status: 101, webSocket: client })
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const seat = this.seatOf(socket)
    const message = parseClientMessage(raw)
    if (!seat || !message) return
    const now = Date.now()

    if (message.t === 'hello') {
      if (seat.peer) return
      // The same tab coming back after its connection dropped: its old place goes first, so it
      // is neither counted twice nor made to share its own name with a ghost.
      if (message.key) {
        for (const [other, held] of [...this.seats]) if (other !== socket && held.key === message.key) this.remove(other, 1000, 'replaced')
      }
      const others = this.peers(socket)
      if (others.length >= ROOM_CAPACITY) {
        socket.send(encode({ t: 'full' }))
        this.remove(socket, 1013, 'room is full')
        return
      }
      // Two people may ask for the same name; the later one gets a number after it.
      const wanted = maskProfanity(message.nickname)
      const nickname = uniqueNickname(
        wanted,
        others.map((other) => other.nickname),
      )
      const peer: PeerState = { id: seat.id, nickname, scarf: message.scarf, hat: message.hat, p: message.p, r: message.r, m: 0 }
      this.seat(socket, { ...seat, peer, key: message.key })
      socket.send(encode({ t: 'welcome', id: seat.id, nickname, renamed: nickname !== wanted, peers: others, history: this.history(now) }))
      this.broadcast({ t: 'join', peer }, socket)
      return
    }

    // Everything else is only for people who have introduced themselves.
    const peer = seat.peer
    if (!peer) return
    const limits = this.limitsFor(socket, now)

    if (message.t === 'move') {
      if (!takeToken(limits.move, MOVE_RATE, now)) return
      this.seat(socket, { ...seat, peer: { ...peer, p: message.p, r: message.r, m: message.m } })
      this.broadcast({ t: 'move', id: peer.id, p: message.p, r: message.r, m: message.m }, socket)
      return
    }

    if (!takeToken(limits.chat, CHAT_RATE, now)) {
      socket.send(encode({ t: 'slow' }))
      return
    }
    const line: ChatLine = { id: peer.id, nickname: peer.nickname, text: maskProfanity(message.text), at: now }
    this.remember(line)
    this.broadcast({ t: 'chat', line })
  }

  override async webSocketClose(socket: WebSocket, code: number, reason: string): Promise<void> {
    // Answer the browser's close frame with the same code where the protocol allows it to be sent.
    const sendable = code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)
    if (sendable) this.remove(socket, code, reason)
    else this.remove(socket)
  }

  override async webSocketError(socket: WebSocket): Promise<void> {
    this.remove(socket, 1011, 'connection error')
  }

  /**
   * What is known about a connection. The socket's own copy is the fallback: a connection that
   * closes while the room is asleep is no longer among `getWebSockets()` when the room wakes up to
   * hear about it, so it is missing from `seats`, and without this nobody would be told it left.
   */
  private seatOf(socket: WebSocket): Seat | null {
    return this.seats.get(socket) ?? (socket.deserializeAttachment() as Seat | null)
  }

  /** Records a connection's state, in memory and on the socket (the copy that outlives hibernation). */
  private seat(socket: WebSocket, seat: Seat): void {
    this.seats.set(socket, seat)
    socket.serializeAttachment(seat)
  }

  /** Everyone who has said hello, except `except`. */
  private peers(except?: WebSocket): PeerState[] {
    const peers: PeerState[] = []
    for (const [socket, seat] of this.seats) if (seat.peer && socket !== except) peers.push(seat.peer)
    return peers
  }

  private limitsFor(socket: WebSocket, now: number): Limits {
    let limits = this.limits.get(socket)
    if (!limits) {
      limits = { chat: fullBucket(CHAT_RATE, now), move: fullBucket(MOVE_RATE, now) }
      this.limits.set(socket, limits)
    }
    return limits
  }

  private broadcast(message: ServerMessage, except?: WebSocket): void {
    const data = encode(message)
    for (const [socket, seat] of this.seats) {
      if (!seat.peer || socket === except) continue
      try {
        socket.send(data)
      } catch {
        // The connection died without saying so; its close or error event tidies up.
      }
    }
  }

  /** Forgets a connection, tells the others if it was someone they could see, and closes it. */
  private remove(socket: WebSocket, code?: number, reason?: string): void {
    const seat = this.seatOf(socket)
    this.seats.delete(socket)
    this.limits.delete(socket)
    if (seat?.peer) this.broadcast({ t: 'leave', id: seat.id })
    try {
      if (code === undefined) socket.close()
      else socket.close(code, reason)
    } catch {
      // Already closed.
    }
  }

  /**
   * Drops connections that never said hello and ones whose tab has gone silent (a laptop lid
   * closed, a phone that left Wi-Fi), so they do not hold a place in the room forever. Run when
   * someone new arrives rather than on a timer, because a timer would keep the object awake.
   */
  private sweep(now: number): void {
    for (const [socket, seat] of [...this.seats]) {
      const heard = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? seat.since
      const silent = now - heard > SILENCE_TIMEOUT_MS
      const stalled = !seat.peer && now - seat.since > HELLO_TIMEOUT_MS
      if (silent || stalled) this.remove(socket, 1001, 'timed out')
    }
  }

  private remember(line: ChatLine): void {
    const sql = this.ctx.storage.sql
    sql.exec('INSERT INTO chat (peer, nickname, text, at) VALUES (?, ?, ?, ?)', line.id, line.nickname, line.text, line.at)
    sql.exec('DELETE FROM chat WHERE seq <= (SELECT MAX(seq) FROM chat) - ?', HISTORY_SIZE)
  }

  /** The last few lines, oldest first, for someone who has just arrived. */
  private history(now: number): ChatLine[] {
    const rows = this.ctx.storage.sql
      .exec<{ peer: string; nickname: string; text: string; at: number }>(
        'SELECT peer, nickname, text, at FROM chat WHERE at > ? ORDER BY seq DESC LIMIT ?',
        now - HISTORY_MAX_AGE_MS,
        HISTORY_SIZE,
      )
      .toArray()
    return rows.reverse().map((row) => ({ id: row.peer, nickname: row.nickname, text: row.text, at: row.at }))
  }
}
