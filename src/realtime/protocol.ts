// What the browser and the room server say to each other, as JSON over one WebSocket.
//
// This file is shared by both sides, so it must stay free of browser and server APIs. The Node
// server runs it as it is, which is why its imports spell out ".ts".

import { hatOf, type HatId } from '../lib/hat.ts'
import { NICKNAME_MAX_LENGTH } from '../lib/nickname.ts'
import { DEFAULT_SCARF, SCARF_COLORS, type ScarfColorId } from '../lib/scarf.ts'

/** Where the room is, on the same host as the page. */
export const ROOM_ENDPOINT = '/api/room'

/** People in the world at once; later arrivals are told the room is full. */
export const ROOM_CAPACITY = 20
export const CHAT_MAX_LENGTH = 120
/** Chat lines kept for people who arrive later. */
export const HISTORY_SIZE = 50
/** How often a moving player reports where they are. */
export const MOVE_INTERVAL_MS = 100
/** Largest message the server will even try to read. */
export const MESSAGE_MAX_BYTES = 1024
/** The heartbeat: these two words as they are, not JSON, so that Cloudflare can answer without waking the room. */
export const PING = 'ping'
export const PONG = 'pong'

export type Vec3 = [x: number, y: number, z: number]

/** 0 standing, 1 walking, 2 running: enough for the other side to animate the walk. */
export type Pace = 0 | 1 | 2

export interface PeerState {
  id: string
  nickname: string
  scarf: ScarfColorId
  hat: HatId
  /** Centre of the player's capsule. */
  p: Vec3
  /** Heading, radians. */
  r: number
  m: Pace
}

export interface ChatLine {
  /** Who said it (peer id). */
  id: string
  nickname: string
  text: string
  /** Milliseconds since the epoch, by the server's clock. */
  at: number
}

export type ClientMessage =
  /**
   * First thing a browser says. It carries where the player stands, so nobody sees them pop in at
   * the crossing first. `key` is a secret the tab made up: saying hello again with the same key
   * (after the connection dropped) takes the tab's old place back instead of adding a second one.
   */
  | { t: 'hello'; nickname: string; scarf: ScarfColorId; hat: HatId; p: Vec3; r: number; key?: string }
  | { t: 'move'; p: Vec3; r: number; m: Pace }
  | { t: 'chat'; text: string }

/** The whole room is full, or this visitor (one address) already has as many places, or has come in as often, as one may. */
export type FullReason = 'room' | 'visitor'

export type ServerMessage =
  /** `nickname` is what the room calls the newcomer; `renamed` says a number was added because the name was taken. */
  | { t: 'welcome'; id: string; nickname: string; renamed: boolean; peers: PeerState[]; history: ChatLine[] }
  | { t: 'join'; peer: PeerState }
  | { t: 'leave'; id: string }
  | { t: 'move'; id: string; p: Vec3; r: number; m: Pace }
  | { t: 'chat'; line: ChatLine }
  /** There is no place for this connection, which is closed right after. */
  | { t: 'full'; why: FullReason }
  /** A chat line was dropped because the sender is talking too fast. */
  | { t: 'slow' }

// The town fits well inside these; anything outside is a bug or someone poking at the socket.
const BOUNDS = { xz: 800, yMin: -200, yMax: 400 }

/** Where the town's player starts (the crossing); used when a hello does not say where the player is. */
export const DEFAULT_POSITION: Vec3 = [0, 3, 0]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
/** Centimetres are plenty for a position. */
const round = (value: number) => Math.round(value * 100) / 100

/** Collapses whitespace and removes control characters. */
export function cleanText(input: string): string {
  // eslint-disable-next-line no-control-regex -- control characters are exactly what is being removed
  return input.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim()
}

const length = (text: string) => [...text].length

/** A tab's key: long enough that nobody can guess someone else's. */
const KEY_PATTERN = /^[A-Za-z0-9-]{16,64}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readVec3(value: unknown): Vec3 | null {
  if (!Array.isArray(value) || value.length !== 3) return null
  const [x, y, z] = value as unknown[]
  if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return null
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null
  return [round(clamp(x, -BOUNDS.xz, BOUNDS.xz)), round(clamp(y, BOUNDS.yMin, BOUNDS.yMax)), round(clamp(z, -BOUNDS.xz, BOUNDS.xz))]
}

/** A heading within one turn, to three decimals, so it stays small on the wire. */
function readHeading(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.round(Math.atan2(Math.sin(value), Math.cos(value)) * 1000) / 1000
}

/**
 * Reads a message from a browser. Everything a stranger can send is checked here. What makes no
 * sense, or is too long, comes back as null. A place outside the town becomes the nearest one at its
 * edge, and a hello whose look or place makes no sense gets the usual one.
 */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (typeof raw !== 'string' || raw.length > MESSAGE_MAX_BYTES) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(data)) return null

  switch (data.t) {
    case 'hello': {
      if (typeof data.nickname !== 'string') return null
      const nickname = cleanText(data.nickname)
      if (nickname === '' || length(nickname) > NICKNAME_MAX_LENGTH) return null
      const scarf = SCARF_COLORS.find((color) => color.id === data.scarf)?.id ?? DEFAULT_SCARF
      const hello: ClientMessage = { t: 'hello', nickname, scarf, hat: hatOf(data.hat).id, p: readVec3(data.p) ?? DEFAULT_POSITION, r: readHeading(data.r) ?? 0 }
      if (typeof data.key === 'string' && KEY_PATTERN.test(data.key)) hello.key = data.key
      return hello
    }
    case 'move': {
      const p = readVec3(data.p)
      const r = readHeading(data.r)
      if (!p || r === null) return null
      if (data.m !== 0 && data.m !== 1 && data.m !== 2) return null
      return { t: 'move', p, r, m: data.m }
    }
    case 'chat': {
      if (typeof data.text !== 'string') return null
      const text = cleanText(data.text)
      if (text === '' || length(text) > CHAT_MAX_LENGTH) return null
      return { t: 'chat', text }
    }
    default:
      return null
  }
}

/** Reads a message from the server. The server is ours, so this only guards against garbage. */
export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== 'string') return null
  try {
    const data: unknown = JSON.parse(raw)
    return isRecord(data) && typeof data.t === 'string' ? (data as ServerMessage) : null
  } catch {
    return null
  }
}
