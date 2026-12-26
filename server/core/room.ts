// The rules of the shared town: who gets a place, what is passed on to whom, and what a connection
// is closed for.
//
// There are no sockets, no storage and no clock in here. A server tells the room what happened and
// gets back a list of things to do about it (see `Effect`). So Cloudflare (server/cloudflare) and
// Node (server/node) run the very same rules, and the tests need neither.

import {
  HISTORY_SIZE,
  MESSAGE_MAX_BYTES,
  parseClientMessage,
  PING,
  PONG,
  ROOM_CAPACITY,
  type ChatLine,
  type ClientMessage,
  type FullReason,
  type PeerState,
  type ServerMessage,
} from '../../src/realtime/protocol.ts'
import { maskProfanity } from './profanity.ts'
import { BAD_FRAME_COST, CHAT_RATE, COMEBACK_COST, FRAME_RATE, fullBucket, MOVE_RATE, takeToken, type Bucket } from './rate-limit.ts'
import { uniqueNickname } from './unique-name.ts'
import { VisitorLimits } from './visitors.ts'

/** Places in the room one visitor (one address, see `addressKey`) may hold, so that one script cannot take them all. */
export const VISITOR_SEATS = 6
/**
 * Sockets one visitor may have open before the server turns down another without opening it. The
 * server counts every socket it still holds, also the ones the room has closed: a client that never
 * answers the close keeps its socket, and those would otherwise pile up without end.
 */
export const VISITOR_SOCKETS = 32
/** A connection has this long to say hello before it is dropped. */
export const HELLO_TIMEOUT_MS = 15_000
/** Browsers send a heartbeat every 20 seconds (once a minute from a background tab); silence this long means the tab is gone. */
export const SILENCE_TIMEOUT_MS = 150_000
/**
 * Someone who has this much waiting to be sent has stopped taking it in: about twenty seconds of a
 * full, busy room. The server gives up on the connection, or it would all pile up in memory.
 */
export const BACKLOG_MAX_BYTES = 256 * 1024
/** Chat older than this is not shown to people who arrive. */
const HISTORY_MAX_AGE_MS = 24 * 60 * 60 * 1000

/**
 * What the room knows about one connection. Plain data, because on Cloudflare it is stored on the
 * socket itself to survive the room being unloaded.
 */
export interface Seat {
  id: string
  /** When the connection was made. */
  since: number
  /** Whose place it is, for the limits that span a visitor's connections (see `addressKey`). */
  address: string
  /** Null until the browser has said hello. */
  peer: PeerState | null
  /** The name asked for, before a number was added to it. */
  wanted?: string
  /** The secret the tab said hello with, if any. Never sent to anyone. */
  key?: string
  /** This connection's allowances. */
  frames: Bucket
  chat: Bucket
  move: Bucket
}

/** Something the server has to do. `C` is whatever it calls a connection by: its socket, or a name in the tests. */
export type Effect<C> =
  | { type: 'send'; to: readonly C[]; message: ServerMessage | typeof PONG }
  | { type: 'close'; connection: C; code: number; reason: string }
  /** The last lines of chat have changed and should be kept for people who arrive later. */
  | { type: 'keep-history'; lines: readonly ChatLine[] }

/** A message as it goes over the wire. */
export const encode = (message: ServerMessage | typeof PONG): string => (message === PONG ? PONG : JSON.stringify(message))

type Hello = Extract<ClientMessage, { t: 'hello' }>
type Move = Extract<ClientMessage, { t: 'move' }>

interface RoomOptions {
  /** The last lines of chat from before the room was unloaded or the server restarted, oldest first. */
  history?: readonly ChatLine[]
  makeId?: () => string
}

export class Room<C> {
  private readonly seats = new Map<C, Seat>()
  private readonly visitors = new VisitorLimits()
  private readonly makeId: () => string
  private history: readonly ChatLine[]

  constructor({ history = [], makeId = () => crypto.randomUUID().slice(0, 8) }: RoomOptions = {}) {
    this.history = history
    this.makeId = makeId
  }

  /** A new connection. It gets its place in the room by saying hello. */
  connect(connection: C, address: string, now: number): void {
    this.seats.set(connection, {
      id: this.makeId(),
      since: now,
      address,
      peer: null,
      frames: fullBucket(FRAME_RATE, now),
      chat: fullBucket(CHAT_RATE, now),
      move: fullBucket(MOVE_RATE, now),
    })
  }

  /** What is known about a connection, or null once the room has let go of it. */
  seatOf(connection: C): Seat | null {
    return this.seats.get(connection) ?? null
  }

  /** Puts back a connection that stayed open while the room was unloaded. */
  restore(connection: C, seat: Seat): void {
    this.seats.set(connection, seat)
  }

  /** A message has come in: its text, or null if it was binary. */
  receive(connection: C, raw: string | null, now: number): Effect<C>[] {
    // A connection the room has let go of (replaced, timed out, refused) has no seat, so nothing it
    // says is heard, even if it never closes.
    const seat = this.seats.get(connection)
    if (!seat) return []
    // Browsers send short text, and nothing else.
    if (raw === null) return this.drop(connection, 1003, 'text only')
    if (raw.length > MESSAGE_MAX_BYTES) return this.drop(connection, 1009, 'message too long')

    // Cloudflare answers heartbeats itself, without waking the room. Elsewhere they arrive here.
    const ping = raw === PING
    const message = ping ? null : parseClientMessage(raw)
    if (!seat.peer && !ping) {
      // A browser's first word is always hello.
      return message?.t === 'hello' ? this.enter(connection, seat, message, now) : this.drop(connection, 1008, 'hello first')
    }

    // Every message is charged to the connection, and one no browser would send costs more. A single
    // bad one is only ignored, so that a small bug on our side never costs anybody their place.
    const fine = ping || (message !== null && message.t !== 'hello')
    if (!takeToken(seat.frames, FRAME_RATE, now, fine ? 1 : BAD_FRAME_COST)) return this.drop(connection, 1008, 'too many messages')
    if (ping) return [{ type: 'send', to: [connection], message: PONG }]
    if (message?.t === 'move') return this.move(connection, seat, message, now)
    if (message?.t === 'chat') return this.chat(connection, seat, message.text, now)
    return []
  }

  /** A connection is gone. */
  leave(connection: C): Effect<C>[] {
    const seat = this.seats.get(connection)
    this.seats.delete(connection)
    return seat?.peer ? [this.tellOthers(connection, { t: 'leave', id: seat.id })] : []
  }

  /**
   * Drops connections that never said hello and ones whose tab has gone silent (a laptop lid closed,
   * a phone that left Wi-Fi), so that they do not hold a place forever. `heardAt` says when anything,
   * a heartbeat included, last came in on a connection; undefined means not since it was made.
   */
  sweep(now: number, heardAt: (connection: C) => number | undefined): Effect<C>[] {
    const effects: Effect<C>[] = []
    for (const [connection, seat] of [...this.seats]) {
      const silent = now - (heardAt(connection) ?? seat.since) > SILENCE_TIMEOUT_MS
      const stalled = !seat.peer && now - seat.since > HELLO_TIMEOUT_MS
      if (silent || stalled) effects.push(...this.drop(connection, 1001, 'timed out'))
    }
    this.visitors.forget(now)
    return effects
  }

  /** A browser introducing itself: it gets a place, takes its old one back, or is told why there is none. */
  private enter(connection: C, seat: Seat, hello: Hello, now: number): Effect<C>[] {
    const wanted = maskProfanity(hello.nickname)
    const before = hello.key ? this.holderOf(hello.key) : null
    if (before?.peer.scarf === hello.scarf && before.peer.hat === hello.hat && before.seat.wanted === wanted) {
      return this.takeOver(connection, seat, before, hello, now)
    }

    // Everything is decided before anybody loses a place, the tab's own old one included.
    const others = this.people(before?.connection)
    if (others.length >= ROOM_CAPACITY) return this.refuse(connection, 'room')
    if (this.placesOf(seat.address, before?.connection) >= VISITOR_SEATS) return this.refuse(connection, 'visitor')
    if (!this.visitors.arrive(seat.address, now)) return this.refuse(connection, 'visitor')

    // The same tab with another name or look: the others see the old one go and the new one come.
    const farewell = before ? this.drop(before.connection, 1000, 'replaced') : []
    // Two people may ask for the same name; the later one gets a number after it.
    const nickname = uniqueNickname(
      wanted,
      others.map((other) => other.nickname),
    )
    const peer: PeerState = { id: seat.id, nickname, scarf: hello.scarf, hat: hello.hat, p: hello.p, r: hello.r, m: 0 }
    this.seats.set(connection, { ...seat, peer, wanted, key: hello.key })
    return [...farewell, this.welcome(connection, peer, wanted, now), this.tellOthers(connection, { t: 'join', peer })]
  }

  /**
   * The same tab, back after its connection dropped. It goes on where it was, under the same id and
   * name, so nobody is told it left and came, and it is not turned away for arriving too often. Its
   * allowances come along too: reconnecting never earns new ones, and costs some, because everyone
   * is told the new position. And the place still counts for whoever took it first. If it counted
   * for the address it comes back from, two addresses could hand their places to each other, never
   * have too many when the next one is taken, and fill the room.
   */
  private takeOver(connection: C, seat: Seat, before: Holder<C>, hello: Hello, now: number): Effect<C>[] {
    if (!takeToken(before.seat.frames, FRAME_RATE, now, COMEBACK_COST)) return this.drop(connection, 1008, 'too many messages')
    const peer: PeerState = { ...before.peer, p: hello.p, r: hello.r, m: 0 }
    this.seats.delete(before.connection)
    this.seats.set(connection, { ...before.seat, since: seat.since, peer })
    return [
      { type: 'close', connection: before.connection, code: 1000, reason: 'replaced' },
      this.welcome(connection, peer, before.seat.wanted, now),
      this.tellOthers(connection, { t: 'move', id: peer.id, p: peer.p, r: peer.r, m: 0 }),
    ]
  }

  private welcome(connection: C, me: PeerState, wanted: string | undefined, now: number): Effect<C> {
    const history = this.history.filter((line) => now - line.at < HISTORY_MAX_AGE_MS)
    const message: ServerMessage = { t: 'welcome', id: me.id, nickname: me.nickname, renamed: me.nickname !== wanted, peers: this.people(connection), history }
    return { type: 'send', to: [connection], message }
  }

  private move(connection: C, seat: Seat, { p, r, m }: Move, now: number): Effect<C>[] {
    if (!seat.peer) return []
    seat.peer = { ...seat.peer, p, r, m }
    // After a network stall a whole walk arrives at once, and most of it can go. Not the stop at its
    // end, though: nothing more comes from someone who stands still, so the others would go on seeing
    // them walk on the spot, somewhere else. It costs only one more, because all of somebody jumping
    // on the spot looks like this, and that must not get them cut off.
    const passOn = takeToken(seat.move, MOVE_RATE, now) || (m === 0 && takeToken(seat.frames, FRAME_RATE, now))
    return passOn ? [this.tellOthers(connection, { t: 'move', id: seat.id, p, r, m })] : []
  }

  private chat(connection: C, seat: Seat, text: string, now: number): Effect<C>[] {
    if (!seat.peer) return []
    if (!this.visitors.chat(seat.address, seat.chat, now)) return [{ type: 'send', to: [connection], message: { t: 'slow' } }]
    const line: ChatLine = { id: seat.id, nickname: seat.peer.nickname, text: maskProfanity(text), at: now }
    this.history = [...this.history, line].slice(-HISTORY_SIZE)
    return [
      { type: 'send', to: this.seated(), message: { t: 'chat', line } },
      { type: 'keep-history', lines: this.history },
    ]
  }

  /** Tells a connection that there is no place for it, and why, and lets go of it. */
  private refuse(connection: C, why: FullReason): Effect<C>[] {
    return [{ type: 'send', to: [connection], message: { t: 'full', why } }, ...this.drop(connection, 1013, why === 'room' ? 'room is full' : 'too many from here')]
  }

  /** Lets go of a connection: the others are told if it was someone they could see, and it is closed. */
  private drop(connection: C, code: number, reason: string): Effect<C>[] {
    return [...this.leave(connection), { type: 'close', connection, code, reason }]
  }

  private tellOthers(connection: C, message: ServerMessage): Effect<C> {
    return { type: 'send', to: this.seated(connection), message }
  }

  /** Connections of everyone who has said hello, except `except`. */
  private seated(except?: C): C[] {
    const connections: C[] = []
    for (const [connection, seat] of this.seats) if (seat.peer && connection !== except) connections.push(connection)
    return connections
  }

  /** Everyone who has said hello, except whoever is at `except`. */
  private people(except?: C): PeerState[] {
    const people: PeerState[] = []
    for (const [connection, seat] of this.seats) if (seat.peer && connection !== except) people.push(seat.peer)
    return people
  }

  /** Places one visitor holds, not counting `except`. */
  private placesOf(address: string, except?: C): number {
    let places = 0
    for (const [connection, seat] of this.seats) if (seat.peer && seat.address === address && connection !== except) places++
    return places
  }

  /** Who said hello with this key, if they still have their place. */
  private holderOf(key: string): Holder<C> | null {
    for (const [connection, seat] of this.seats) if (seat.key === key && seat.peer) return { connection, seat, peer: seat.peer }
    return null
  }
}

interface Holder<C> {
  connection: C
  seat: Seat
  peer: PeerState
}
