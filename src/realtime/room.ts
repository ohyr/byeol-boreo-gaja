import { exposeDebug } from '@/lib/debug'
import type { HatId } from '@/lib/hat'
import { randomId } from '@/lib/random-id'
import type { ScarfColorId } from '@/lib/scarf'
import { openRoom, type RoomConnection } from './connection'
import { peerMotion } from './peer-motion'
import { CHAT_MAX_LENGTH, cleanText, ROOM_ENDPOINT, type Pace, type Vec3 } from './protocol'
import { useRoomStore } from './store'

export interface RoomEntry {
  nickname: string
  scarf: ScarfColorId
  hat: HatId
  /** Where the player is, and which way they face, at the moment of (re)connecting. */
  position: () => Vec3
  facing: () => number
}

/** The room lives on the same host as the page: whatever serves the site also runs the room. */
function roomUrl(): string {
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${scheme}://${window.location.host}${ROOM_ENDPOINT}`
}

let connection: RoomConnection | null = null
/** This tab's secret: lets it take its own place back after a dropped connection (see the protocol). */
const key = randomId()
/** Position reports sent since the page loaded: a development aid for checking that standing still is silent. */
const sent = { moves: 0 }

exposeDebug('room', { store: useRoomStore, peerMotion, sent })

/** Joins the shared world. Returns the way out. */
export function enterRoom(entry: RoomEntry): () => void {
  const opened = openRoom({
    url: roomUrl(),
    hello: () => ({ t: 'hello', nickname: entry.nickname, scarf: entry.scarf, hat: entry.hat, p: entry.position(), r: entry.facing(), key }),
    onStatus: (status) => {
      if (status !== 'online') peerMotion.clear()
      useRoomStore.getState().setStatus(status)
    },
    onMessage: (message) => {
      switch (message.t) {
        case 'welcome':
          peerMotion.clear()
          for (const peer of message.peers) peerMotion.set(peer.id, { p: peer.p, r: peer.r, m: peer.m })
          break
        case 'join':
          peerMotion.set(message.peer.id, { p: message.peer.p, r: message.peer.r, m: message.peer.m })
          break
        case 'leave':
          peerMotion.delete(message.id)
          break
        case 'move':
          // The scene reads this every frame; React never hears about it.
          if (peerMotion.has(message.id)) peerMotion.set(message.id, { p: message.p, r: message.r, m: message.m })
          return
      }
      useRoomStore.getState().receive(message)
    },
  })
  connection = opened

  return () => {
    opened.close()
    if (connection === opened) connection = null
    peerMotion.clear()
    useRoomStore.getState().reset()
  }
}

/** Says something to the room. False if it was not sent (empty, too long, or not connected). */
export function sendChat(text: string): boolean {
  const clean = cleanText(text)
  if (clean === '' || [...clean].length > CHAT_MAX_LENGTH) return false
  return connection?.send({ t: 'chat', text: clean }) ?? false
}

/** Tells the room where the player is. False while there is no one to tell. */
export function reportMove(p: Vec3, r: number, m: Pace): boolean {
  const ok = connection?.send({ t: 'move', p, r, m }) ?? false
  if (ok) sent.moves++
  return ok
}
