import { create } from 'zustand'
import { hatOf, type HatId } from '@/lib/hat'
import type { ScarfColorId } from '@/lib/scarf'
import type { RoomStatus } from './connection'
import type { ChatLine, ServerMessage } from './protocol'

/** Who someone is. Where they are lives in peer-motion.ts, so walking around re-renders nothing. */
export interface PeerIdentity {
  id: string
  nickname: string
  scarf: ScarfColorId
  hat: HatId
}

export interface ChatEntry {
  key: string
  /** A line somebody said, or a note from the room itself (arrivals, departures, warnings). */
  kind: 'chat' | 'notice'
  /** Who said it; absent on notices. */
  id?: string
  nickname?: string
  text: string
}

/** Lines kept on screen; older ones scroll away for good. */
export const CHAT_LOG_SIZE = 100

/** The last thing somebody said while the visitor was there, for the bubble over their head. */
export interface SpeechBubble {
  /** Changes with every line, so the same words said twice still pop up again. */
  key: string
  text: string
}

interface RoomState {
  /** idle: not in the world. */
  status: 'idle' | RoomStatus
  selfId: string | null
  /** What the room calls me: my nickname, or that with a number tagged on if it was taken. */
  selfName: string | null
  /** Everyone else in the room, by id. */
  peers: Record<string, PeerIdentity>
  entries: ChatEntry[]
  /** By speaker id, the visitor's own included. Only lines said live: the history shows none. */
  bubbles: Record<string, SpeechBubble>
  /** Lines from other people since the chat was last looked at. */
  unread: number
  setStatus: (status: RoomStatus) => void
  receive: (message: ServerMessage) => void
  markRead: () => void
  reset: () => void
}

const empty = (): Pick<RoomState, 'status' | 'selfId' | 'selfName' | 'peers' | 'entries' | 'bubbles' | 'unread'> => ({
  status: 'idle',
  selfId: null,
  selfName: null,
  peers: {},
  entries: [],
  bubbles: {},
  unread: 0,
})

let nextKey = 0
const said = (line: ChatLine): ChatEntry => ({ key: `e${++nextKey}`, kind: 'chat', id: line.id, nickname: line.nickname, text: line.text })
const notice = (text: string): ChatEntry => ({ key: `e${++nextKey}`, kind: 'notice', text })
const append = (entries: ChatEntry[], entry: ChatEntry) => [...entries, entry].slice(-CHAT_LOG_SIZE)

export const useRoomStore = create<RoomState>((set) => ({
  ...empty(),
  // Out of the room there is nobody to show; the chat stays on screen until the next welcome.
  setStatus: (status) => set(status === 'online' ? { status } : { status, selfId: null, selfName: null, peers: {}, bubbles: {} }),
  receive: (message) =>
    set((state) => {
      switch (message.t) {
        case 'welcome': {
          const peers: Record<string, PeerIdentity> = {}
          for (const peer of message.peers) peers[peer.id] = { id: peer.id, nickname: peer.nickname, scarf: peer.scarf, hat: hatOf(peer.hat).id }
          // The server's recent lines replace the log, so a reconnection never shows a line twice.
          const entries = message.history.map(said)
          if (message.renamed) entries.push(notice(`같은 이름을 쓰는 분이 있어요. 여기서는 이렇게 보여요: ${message.nickname}`))
          return { selfId: message.id, selfName: message.nickname, peers, entries, bubbles: {}, unread: 0 }
        }
        case 'join': {
          const { id, nickname, scarf, hat } = message.peer
          return { peers: { ...state.peers, [id]: { id, nickname, scarf, hat: hatOf(hat).id } }, entries: append(state.entries, notice(`${nickname} 님이 들어왔어요`)) }
        }
        case 'leave': {
          const gone = state.peers[message.id]
          if (!gone) return state
          const peers = { ...state.peers }
          delete peers[message.id]
          const bubbles = { ...state.bubbles }
          delete bubbles[message.id]
          return { peers, bubbles, entries: append(state.entries, notice(`${gone.nickname} 님이 나갔어요`)) }
        }
        case 'chat': {
          const entry = said(message.line)
          return {
            entries: append(state.entries, entry),
            bubbles: { ...state.bubbles, [message.line.id]: { key: entry.key, text: entry.text } },
            unread: message.line.id === state.selfId ? state.unread : state.unread + 1,
          }
        }
        case 'slow':
          return { entries: append(state.entries, notice('메시지를 너무 빨리 보내고 있어요. 잠시 후 다시 보내 주세요.')) }
        default:
          return state
      }
    }),
  markRead: () => set((state) => (state.unread === 0 ? state : { unread: 0 })),
  reset: () => set(empty()),
}))
